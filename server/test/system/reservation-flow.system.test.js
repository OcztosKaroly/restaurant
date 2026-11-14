const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  requestJson,
  registerAndLogin,
  getRestaurants,
  findAvailableSeedSlot,
  createReservation,
  cancelUserReservation,
} = require('./system-test-helpers');

/**
 * Verifies the complete registered-user reservation lifecycle against real services.
 *
 * The flow covers readiness, registration, login, seeded restaurant discovery,
 * availability lookup, reservation persistence, reservation listing and
 * authenticated cancellation.
 */
test('supports a registered user reservation lifecycle with seeded MongoDB data', async () => {
  const health = await requestJson('/health', { expectedStatus: 200 });
  assert.equal(health.status, 'ok');

  const session = await registerAndLogin('Reservation');
  const restaurants = await getRestaurants();
  const selectedSlot = await findAvailableSeedSlot(restaurants);
  const reservation = await createReservation(session.user, selectedSlot, {
    token: session.token,
  });

  assert.equal(reservation.status, 'active');
  assert.equal(reservation.restaurantId, selectedSlot.restaurant.id);

  const listedReservations = await requestJson('/my-reservations', {
    expectedStatus: 200,
    token: session.token,
  });
  assert.ok(
    listedReservations.items.some(item => item.id === reservation.id && item.status === 'active')
  );

  const cancelledReservation = await cancelUserReservation(
    session.token,
    reservation.id,
    session.user.password
  );
  assert.equal(cancelledReservation.id, reservation.id);
  assert.equal(cancelledReservation.status, 'cancelled');

  const reservationsAfterCancellation = await requestJson('/my-reservations', {
    expectedStatus: 200,
    token: session.token,
  });
  assert.ok(
    reservationsAfterCancellation.items.some(
      item => item.id === reservation.id && item.status === 'cancelled'
    )
  );
});
