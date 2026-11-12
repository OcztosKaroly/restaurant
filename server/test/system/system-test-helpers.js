const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const BASE_URL = (process.env.SYSTEM_TEST_BASE_URL || 'http://localhost:3000/api').replace(/\/$/, '');
const TEST_PASSWORD = 'SystemTest123';

/**
 * Sends a JSON request to the running backend and returns its decoded response.
 *
 * The helper deliberately uses the real HTTP boundary. System tests therefore
 * cover Express routing, middleware, persistence and the seeded MongoDB state.
 */
async function requestJson(path, {
  expectedStatus,
  method = 'GET',
  token,
  body,
}) {
  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const responseText = await response.text();
  let payload = null;

  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = responseText;
    }
  }

  assert.equal(
    response.status,
    expectedStatus,
    `${method} ${path} returned ${response.status}: ${JSON.stringify(payload)}`
  );

  return payload;
}

function createUniqueUser(label) {
  const uniqueId = crypto.randomUUID();
  return {
    firstName: 'System',
    lastName: `${label} Tester`,
    email: `system-${label.toLowerCase()}-${uniqueId}@system.test`,
    phone: '+36309990001',
    password: TEST_PASSWORD,
  };
}

async function registerAndLogin(label) {
  const user = createUniqueUser(label);
  const registration = await requestJson('/auth/register', {
    expectedStatus: 201,
    method: 'POST',
    body: user,
  });
  assert.equal(registration.email, user.email);

  const session = await requestJson('/auth/login', {
    expectedStatus: 200,
    method: 'POST',
    body: {
      email: user.email,
      password: user.password,
      rememberMe: false,
    },
  });
  assert.equal(typeof session.token, 'string');
  assert.ok(session.token.length > 0);

  return {
    user,
    token: session.token,
  };
}

async function loginSeededAdmin() {
  const email = process.env.SYSTEM_TEST_ADMIN_EMAIL || 'admin@restauranthub.com';
  const password = process.env.SYSTEM_TEST_ADMIN_PASSWORD || 'Admin123';
  const session = await requestJson('/auth/login', {
    expectedStatus: 200,
    method: 'POST',
    body: {
      email,
      password,
      rememberMe: false,
    },
  });

  assert.equal(typeof session.token, 'string');
  return session.token;
}

function formatDateOnly(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatLocalDateTime(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}:00`;
}

async function getRestaurants() {
  const restaurants = await requestJson('/restaurants', { expectedStatus: 200 });
  assert.ok(Array.isArray(restaurants));
  assert.ok(restaurants.length > 0, 'The init dataset must contain at least one restaurant.');
  return restaurants;
}

/**
 * Finds a real available slot from the restaurants returned by the API.
 *
 * The date is calculated at runtime because the init dataset contains relative
 * reservation dates and the booking window is intentionally time-dependent.
 */
async function findAvailableSeedSlot(restaurants, {
  partySize = 1,
  startDayOffset = 1,
  maxDayOffset = 14,
  excludedSlotKeys = new Set(),
} = {}) {
  for (let dayOffset = startDayOffset; dayOffset <= maxDayOffset; dayOffset += 1) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + dayOffset);
    const dateOnly = formatDateOnly(date);

    for (const restaurant of restaurants) {
      const availability = await requestJson(
        `/restaurants/${restaurant.id}/booking-availability?date=${dateOnly}&partySize=${partySize}`,
        { expectedStatus: 200 }
      );
      const slot = Array.isArray(availability?.slots)
        ? availability.slots.find(candidate => (
          candidate.isAvailable
          && !excludedSlotKeys.has(`${restaurant.id}|${candidate.slotStart}`)
        ))
        : null;

      if (slot) {
        return {
          restaurant,
          date: dateOnly,
          slot,
          key: `${restaurant.id}|${slot.slotStart}`,
        };
      }
    }
  }

  assert.fail(`The seeded restaurants do not contain an available slot for party size ${partySize}.`);
}

function buildReservationBody(user, selectedSlot, overrides = {}) {
  return {
    restaurantId: selectedSlot.restaurant.id,
    customerLastName: user.lastName,
    customerFirstName: user.firstName,
    customerEmail: user.email,
    customerPhone: user.phone,
    partySize: 1,
    startAt: selectedSlot.slot.slotStart,
    endAt: selectedSlot.slot.slotEnd,
    preferences: {
      seatingArea: 'any',
      specialOccasion: 'System test',
      notes: 'Created by the real API system test.',
    },
    ...overrides,
  };
}

async function createReservation(user, selectedSlot, {
  token,
  expectedStatus = 201,
  overrides,
} = {}) {
  return requestJson('/reservations', {
    expectedStatus,
    method: 'POST',
    token,
    body: buildReservationBody(user, selectedSlot, overrides),
  });
}

async function cancelUserReservation(token, reservationId, password, reason = 'System test cleanup.') {
  return requestJson(`/reservations/${reservationId}/cancel`, {
    expectedStatus: 200,
    method: 'POST',
    token,
    body: {
      password,
      reason,
    },
  });
}

module.exports = {
  TEST_PASSWORD,
  requestJson,
  createUniqueUser,
  registerAndLogin,
  loginSeededAdmin,
  formatDateOnly,
  formatLocalDateTime,
  getRestaurants,
  findAvailableSeedSlot,
  buildReservationBody,
  createReservation,
  cancelUserReservation,
};
