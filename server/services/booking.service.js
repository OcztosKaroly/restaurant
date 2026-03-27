function createBookingService({ CapacitySlot, Reservation }) {
  async function upsertCapacitySlotsBulk({ restaurantId, start, end, maxGuests, isOpen, buildHourlySlots }) {
    const slots = buildHourlySlots(start, end);
    const bulkOps = slots.map(slotStart => {
      const slotEnd = new Date(slotStart.getTime());
      slotEnd.setUTCHours(slotEnd.getUTCHours() + 1);
      return {
        updateOne: {
          filter: { restaurantId, slotStart },
          update: {
            $set: {
              slotEnd,
              maxGuests,
              isOpen,
            },
            $setOnInsert: {
              reservedGuests: 0,
            },
          },
          upsert: true,
        },
      };
    });

    const result = await CapacitySlot.bulkWrite(bulkOps, { ordered: true });
    return {
      slotCount: slots.length,
      result,
    };
  }

  async function listCapacitySlotsInRange({ restaurantId, from, to }) {
    const slots = await CapacitySlot.find({
      restaurantId,
      slotStart: { $gte: from, $lt: to },
    }).sort({ slotStart: 1 });

    return slots.map(slot => ({
      _id: slot._id,
      slotStart: slot.slotStart,
      slotEnd: slot.slotEnd,
      maxGuests: slot.maxGuests,
      reservedGuests: slot.reservedGuests,
      availableGuests: Math.max(slot.maxGuests - slot.reservedGuests, 0),
      isOpen: slot.isOpen,
    }));
  }

  async function listCapacitySlotsRaw({ restaurantId, from, to }) {
    return CapacitySlot.find({
      restaurantId,
      slotStart: { $gte: from, $lt: to },
    }).lean();
  }

  async function reserveCapacitySlot({ restaurantId, slotStart, partySize }) {
    return CapacitySlot.findOneAndUpdate(
      {
        restaurantId,
        slotStart,
        isOpen: true,
        $expr: {
          $lte: [
            {
              $add: ['$reservedGuests', partySize],
            },
            '$maxGuests',
          ],
        },
      },
      {
        $inc: {
          reservedGuests: partySize,
        },
      },
      {
        new: true,
      }
    );
  }

  async function createReservation(payload) {
    return Reservation.create(payload);
  }

  async function findReservationById(reservationId) {
    return Reservation.findById(reservationId);
  }

  async function releaseReservationSlot({ restaurantId, slotStart, partySize }) {
    return CapacitySlot.updateOne(
      {
        restaurantId,
        slotStart,
        reservedGuests: { $gte: partySize },
      },
      {
        $inc: {
          reservedGuests: -partySize,
        },
      }
    );
  }

  async function saveReservation(reservation) {
    return reservation.save();
  }

  async function listReservationsForUser({ userId }) {
    return Reservation.find({ userId })
      .populate('restaurantId', 'name slug location')
      .sort({ startAt: 1, createdAt: 1 })
      .lean();
  }

  async function findActiveGuestReservation({ lastName, firstName, email, phone, now }) {
    return Reservation.findOne({
      userId: null,
      'contact.lastName': lastName,
      'contact.firstName': firstName,
      'contact.email': email,
      'contact.phone': phone,
      status: 'active',
      endAt: { $gte: now },
    })
      .populate('restaurantId', 'name slug location')
      .sort({ startAt: 1, createdAt: 1 })
      .lean();
  }

  return {
    upsertCapacitySlotsBulk,
    listCapacitySlotsInRange,
    listCapacitySlotsRaw,
    reserveCapacitySlot,
    createReservation,
    findReservationById,
    releaseReservationSlot,
    saveReservation,
    listReservationsForUser,
    findActiveGuestReservation,
  };
}

module.exports = { createBookingService };
