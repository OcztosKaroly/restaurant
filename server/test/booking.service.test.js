const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createBookingService } = require('../services/booking.service');

/**
 * Verifies that capacity responses expose remaining guests and never return a
 * negative availability value to callers.
 */
test('listCapacitySlotsInRange maps available capacity and clamps negative values', async () => {
  const start = new Date('2026-11-12T10:00:00.000Z');
  const end = new Date('2026-11-12T12:00:00.000Z');
  const slots = [
    {
      _id: 'slot-1',
      slotStart: start,
      slotEnd: new Date('2026-11-12T11:00:00.000Z'),
      maxGuests: 8,
      reservedGuests: 3,
      isOpen: true,
    },
    {
      _id: 'slot-2',
      slotStart: end,
      slotEnd: new Date('2026-11-12T13:00:00.000Z'),
      maxGuests: 4,
      reservedGuests: 6,
      isOpen: false,
    },
  ];
  let query;
  const service = createBookingService({
    CapacitySlot: {
      find(receivedQuery) {
        query = receivedQuery;
        return {
          sort: async () => slots,
        };
      },
    },
    Reservation: {},
  });

  const result = await service.listCapacitySlotsInRange({
    restaurantId: 'restaurant-1',
    from: start,
    to: new Date('2026-11-12T13:00:00.000Z'),
  });

  assert.deepEqual(query, {
    restaurantId: 'restaurant-1',
    slotStart: { $gte: start, $lt: new Date('2026-11-12T13:00:00.000Z') },
  });
  assert.equal(result[0].availableGuests, 5);
  assert.equal(result[1].availableGuests, 0);
  assert.equal(result[1].isOpen, false);
});

/**
 * Verifies the atomic update filter used to reserve a slot, including the
 * open-state and remaining-capacity constraints.
 */
test('reserveCapacitySlot updates only an open slot with enough remaining capacity', async () => {
  let receivedArguments;
  const updatedSlot = { _id: 'slot-1', reservedGuests: 4 };
  const service = createBookingService({
    CapacitySlot: {
      findOneAndUpdate(...args) {
        receivedArguments = args;
        return Promise.resolve(updatedSlot);
      },
    },
    Reservation: {},
  });

  const result = await service.reserveCapacitySlot({
    restaurantId: 'restaurant-1',
    slotStart: new Date('2026-11-12T10:00:00.000Z'),
    partySize: 2,
  });

  assert.equal(result, updatedSlot);
  assert.equal(receivedArguments[0].restaurantId, 'restaurant-1');
  assert.equal(receivedArguments[0].isOpen, true);
  assert.deepEqual(receivedArguments[0].$expr.$lte[0], {
    $add: ['$reservedGuests', 2],
  });
  assert.equal(receivedArguments[0].$expr.$lte[1], '$maxGuests');
  assert.deepEqual(receivedArguments[1], { $inc: { reservedGuests: 2 } });
  assert.deepEqual(receivedArguments[2], { new: true });
});

/**
 * Verifies that bulk capacity updates create one deterministic upsert operation
 * for every generated hourly slot.
 */
test('upsertCapacitySlotsBulk creates one upsert operation per hourly slot', async () => {
  const firstSlot = new Date('2026-11-12T10:00:00.000Z');
  const secondSlot = new Date('2026-11-12T11:00:00.000Z');
  let operations;
  const service = createBookingService({
    CapacitySlot: {
      bulkWrite(receivedOperations, options) {
        operations = { receivedOperations, options };
        return Promise.resolve({ acknowledged: true });
      },
    },
    Reservation: {},
  });

  const result = await service.upsertCapacitySlotsBulk({
    restaurantId: 'restaurant-1',
    start: firstSlot,
    end: secondSlot,
    maxGuests: 12,
    isOpen: true,
    buildHourlySlots: () => [firstSlot, secondSlot],
  });

  assert.equal(result.slotCount, 2);
  assert.deepEqual(operations.options, { ordered: true });
  assert.equal(operations.receivedOperations.length, 2);
  assert.deepEqual(operations.receivedOperations[0].updateOne.filter, {
    restaurantId: 'restaurant-1',
    slotStart: firstSlot,
  });
  assert.deepEqual(operations.receivedOperations[0].updateOne.update.$set, {
    slotEnd: new Date('2026-11-12T11:00:00.000Z'),
    maxGuests: 12,
    isOpen: true,
  });
  assert.deepEqual(operations.receivedOperations[0].updateOne.update.$setOnInsert, {
    reservedGuests: 0,
  });
  assert.equal(operations.receivedOperations[0].updateOne.upsert, true);
});
