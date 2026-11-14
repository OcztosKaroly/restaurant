const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  requestJson,
  registerAndLogin,
  loginSeededAdmin,
  getRestaurants,
  findAvailableSeedSlot,
  formatDateOnly,
  formatLocalDateTime,
  createUniqueUser,
  createReservation,
  cancelUserReservation,
} = require('./system-test-helpers');

/**
 * Verifies that a visitor can browse the seeded restaurant and menu catalog.
 */
test('browses the seeded restaurant and menu catalog', async () => {
  const restaurants = await getRestaurants();
  const restaurant = restaurants[0];

  const details = await requestJson(`/restaurants/${restaurant.id}`, { expectedStatus: 200 });
  assert.equal(details.id, restaurant.id);
  assert.ok(Array.isArray(details.openingHoursWeekly));

  const menus = await requestJson(`/restaurants/${restaurant.id}/menus`, { expectedStatus: 200 });
  assert.ok(Array.isArray(menus));

  const menuItems = await requestJson(`/restaurants/${restaurant.id}/menu-items?limit=50`, {
    expectedStatus: 200,
  });
  assert.ok(Array.isArray(menuItems.items));
  assert.equal(typeof menuItems.total, 'number');

  const dishes = await requestJson('/dishes?limit=5', { expectedStatus: 200 });
  assert.ok(Array.isArray(dishes.items));
  assert.ok(dishes.total > 0);
});

/**
 * Verifies guest reservation lookup and administrator cleanup of the guest booking.
 */
test('creates and looks up a guest reservation', async () => {
  const restaurants = await getRestaurants();
  const adminToken = await loginSeededAdmin();
  const managedOptions = await requestJson('/admin/restaurant-options', {
    expectedStatus: 200,
    token: adminToken,
  });
  const managedRestaurant = managedOptions.items[0];
  assert.ok(managedRestaurant, 'The seed dataset must contain an administrator-managed restaurant.');

  const guest = createUniqueUser('Guest');
  const selectedSlot = await findAvailableSeedSlot([managedRestaurant]);
  const reservation = await createReservation(guest, selectedSlot);

  try {
    const lookup = await requestJson(
      `/reservations/active-lookup?lastName=${encodeURIComponent(guest.lastName)}`
        + `&firstName=${encodeURIComponent(guest.firstName)}`
        + `&email=${encodeURIComponent(guest.email)}`
        + `&phone=${encodeURIComponent(guest.phone)}`,
      { expectedStatus: 200 }
    );
    assert.ok(lookup.items.some(item => item.id === reservation.id && item.status === 'active'));
  } finally {
    const adminCancellation = await requestJson(
      `/admin/my-reservations/${reservation.id}/cancel`,
      {
        expectedStatus: 200,
        method: 'POST',
        token: adminToken,
        body: {
          restaurantId: selectedSlot.restaurant.id,
          adminPassword: process.env.SYSTEM_TEST_ADMIN_PASSWORD || 'Admin123',
          reason: 'System test cleanup.',
        },
      }
    );
    assert.equal(adminCancellation.id, reservation.id);
    assert.equal(adminCancellation.status, 'no_show');
  }
});

/**
 * Verifies profile persistence and login recovery after changing the password.
 */
test('updates a user profile and logs in with the new password', async () => {
  const session = await registerAndLogin('Profile');
  const newPassword = 'SystemUpdated123';

  const updated = await requestJson('/auth/profile', {
    expectedStatus: 200,
    method: 'PUT',
    token: session.token,
    body: {
      firstName: 'Updated',
      lastName: 'Profile Tester',
      phone: '+36309990002',
      currentPassword: session.user.password,
      newPassword,
    },
  });

  assert.equal(updated.user.firstName, 'Updated');
  assert.equal(updated.user.lastName, 'Profile Tester');
  assert.equal(updated.user.phone, '+36309990002');

  const newSession = await requestJson('/auth/login', {
    expectedStatus: 200,
    method: 'POST',
    body: {
      email: session.user.email,
      password: newPassword,
      rememberMe: false,
    },
  });
  assert.equal(typeof newSession.token, 'string');
});

/**
 * Verifies that persisted dietary and favorite-restaurant preferences can be
 * saved and read back through the authenticated API.
 */
test('persists and reloads user preferences', async () => {
  const session = await registerAndLogin('Preferences');
  const restaurants = await getRestaurants();
  const initialPreferences = await requestJson('/user/preferences', {
    expectedStatus: 200,
    token: session.token,
  });
  const allergy = initialPreferences.allFlags.find(flag => flag.type === 'allergy');
  const sensitivity = initialPreferences.allFlags.find(flag => flag.type === 'sensitivity');
  assert.ok(allergy);
  assert.ok(sensitivity);

  await requestJson('/user/preferences', {
    expectedStatus: 200,
    method: 'PUT',
    token: session.token,
    body: {
      favoriteRestaurantIds: [restaurants[0].id],
      allergyFlagIds: [allergy.id],
      sensitivityFlagIds: [sensitivity.id],
    },
  });

  const persistedPreferences = await requestJson('/user/preferences', {
    expectedStatus: 200,
    token: session.token,
  });
  assert.deepEqual(persistedPreferences.favoriteRestaurantIds, [restaurants[0].id]);
  assert.deepEqual(persistedPreferences.allergyFlagIds, [allergy.id]);
  assert.deepEqual(persistedPreferences.sensitivityFlagIds, [sensitivity.id]);
});

/**
 * Verifies that an invalid login is rejected and a subsequent valid login
 * recovers without requiring a database reset.
 */
test('recovers from an invalid login attempt', async () => {
  const session = await registerAndLogin('LoginRecovery');
  const failedLogin = await requestJson('/auth/login', {
    expectedStatus: 401,
    method: 'POST',
    body: {
      email: session.user.email,
      password: 'WrongPassword123',
      rememberMe: false,
    },
  });
  assert.match(failedLogin.error, /Hibás email vagy jelszó/);

  const recoveredSession = await requestJson('/auth/login', {
    expectedStatus: 200,
    method: 'POST',
    body: {
      email: session.user.email,
      password: session.user.password,
      rememberMe: false,
    },
  });
  const reservations = await requestJson('/my-reservations', {
    expectedStatus: 200,
    token: recoveredSession.token,
  });
  assert.ok(Array.isArray(reservations.items));
});

/**
 * Verifies invalid availability input is rejected before a valid availability
 * response is returned for the same real restaurant.
 */
test('rejects invalid availability input and returns valid slots', async () => {
  const restaurants = await getRestaurants();
  const restaurant = restaurants[0];

  const invalid = await requestJson(
    `/restaurants/${restaurant.id}/booking-availability?date=not-a-date&partySize=1`,
    { expectedStatus: 400 }
  );
  assert.match(invalid.error, /Invalid date/);

  const selectedSlot = await findAvailableSeedSlot(restaurants);
  assert.equal(selectedSlot.slot.isAvailable, true);
});

/**
 * Verifies atomic capacity rejection: filling a real slot makes the next
 * reservation fail and does not increase the persisted reserved guest count.
 */
test('rejects a reservation that exceeds the real slot capacity', async () => {
  const session = await registerAndLogin('Capacity');
  const restaurants = await getRestaurants();
  const selectedSlot = await findAvailableSeedSlot(restaurants);
  const fullPartySize = selectedSlot.slot.availableGuests;
  assert.ok(Number.isInteger(fullPartySize) && fullPartySize > 0);

  let reservation;
  try {
    reservation = await createReservation(session.user, selectedSlot, {
      token: session.token,
      overrides: { partySize: fullPartySize },
    });

    const afterFullBooking = await requestJson(
      `/restaurants/${selectedSlot.restaurant.id}/booking-availability`
        + `?date=${selectedSlot.date}&partySize=1`,
      { expectedStatus: 200 }
    );
    const sameSlot = afterFullBooking.slots.find(
      slot => slot.slotStart === selectedSlot.slot.slotStart
    );
    assert.ok(sameSlot);
    assert.equal(sameSlot.isAvailable, false);
    assert.ok(sameSlot.reservedGuests >= sameSlot.maxGuests);

    const overflow = await createReservation(session.user, selectedSlot, {
      token: session.token,
      expectedStatus: 409,
      overrides: { partySize: 1 },
    });
    assert.match(overflow.error, /not available/);
  } finally {
    if (reservation) {
      const cancelled = await cancelUserReservation(
        session.token,
        reservation.id,
        session.user.password
      );
      assert.equal(cancelled.status, 'cancelled');
    }
  }
});

/**
 * Verifies the active-reservation limit by creating three real bookings and
 * checking that the fourth request is rejected.
 */
test('rejects a fourth active reservation for one email address', async () => {
  const session = await registerAndLogin('ReservationLimit');
  const restaurants = await getRestaurants();
  const selectedSlots = [];
  const excludedSlotKeys = new Set();
  const reservations = [];

  try {
    for (let index = 0; index < 4; index += 1) {
      const selectedSlot = await findAvailableSeedSlot(restaurants, { excludedSlotKeys });
      selectedSlots.push(selectedSlot);
      excludedSlotKeys.add(selectedSlot.key);
    }

    for (const selectedSlot of selectedSlots.slice(0, 3)) {
      reservations.push(await createReservation(session.user, selectedSlot, {
        token: session.token,
      }));
    }

    const rejected = await createReservation(session.user, selectedSlots[3], {
      token: session.token,
      expectedStatus: 429,
    });
    assert.match(rejected.error, /Legfeljebb 3 aktív foglalás/);
  } finally {
    for (const reservation of reservations) {
      const cancelled = await cancelUserReservation(
        session.token,
        reservation.id,
        session.user.password
      );
      assert.equal(cancelled.status, 'cancelled');
    }
  }
});

/**
 * Verifies that a normal user cannot enter an administrator-only API surface.
 */
test('rejects a normal user on an administrator endpoint', async () => {
  const session = await registerAndLogin('Authorization');
  const response = await requestJson('/admin/restaurant-options', {
    expectedStatus: 403,
    token: session.token,
  });
  assert.match(response.error, /jogosultság|szerepkör/i);
});

/**
 * Verifies an administrator can create capacity slots for the managed seeded
 * restaurant and read the persisted slots back.
 */
test('allows an administrator to manage capacity for a managed restaurant', async () => {
  const adminToken = await loginSeededAdmin();
  const managedRestaurantResponse = await requestJson('/admin/my-restaurant', {
    expectedStatus: 200,
    token: adminToken,
  });
  const managedRestaurant = managedRestaurantResponse.item;
  assert.ok(managedRestaurant?.id);

  const start = new Date();
  start.setDate(start.getDate() + 10);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + (2 * 60 * 60 * 1000));

  const update = await requestJson('/admin/my-capacity-slots/bulk', {
    expectedStatus: 200,
    method: 'POST',
    token: adminToken,
    body: {
      startAt: formatLocalDateTime(start),
      endAt: formatLocalDateTime(end),
      isOpen: true,
    },
  });
  assert.equal(update.slotCount, 2);

  const capacity = await requestJson(
    `/admin/my-capacity-slots?from=${encodeURIComponent(formatLocalDateTime(start))}`
      + `&to=${encodeURIComponent(formatLocalDateTime(end))}`,
    {
      expectedStatus: 200,
      token: adminToken,
    }
  );
  assert.ok(capacity.items.length >= 2);
  assert.ok(capacity.items.some(item => item.slotStart === formatLocalDateTime(start)));
});
