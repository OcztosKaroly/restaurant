const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const http = require('node:http');
const crypto = require('node:crypto');
const { test, before, after } = require('node:test');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:7400';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration-test-jwt-secret';
process.env.REFRESH_TOKEN_PEPPER = process.env.REFRESH_TOKEN_PEPPER || 'integration-test-refresh-pepper';

const createApp = require('../../app');
const { initializeDatabase } = require('../../routes/api');
const Restaurant = require('../../models/Restaurant');
const User = require('../../models/User');
const DietaryFlag = require('../../models/DietaryFlag');
const Reservation = require('../../models/Reservation');
const CapacitySlot = require('../../models/CapacitySlot');
const { metrics } = require('../../services/metrics.service');

function getLocalKubernetesMongoUri() {
  const username = execFileSync('kubectl', [
    '-n',
    'restaurant-dev',
    'get',
    'secret',
    'restaurant-runtime-secrets',
    '-o',
    'jsonpath={.data.MONGO_INITDB_ROOT_USERNAME}',
  ], { encoding: 'utf8' }).trim();
  const encodedPassword = execFileSync('kubectl', [
    '-n',
    'restaurant-dev',
    'get',
    'secret',
    'restaurant-runtime-secrets',
    '-o',
    'jsonpath={.data.MONGO_INITDB_ROOT_PASSWORD}',
  ], { encoding: 'utf8' }).trim();

  if (!username || !encodedPassword) {
    throw new Error('The restaurant-dev runtime Secret does not contain MongoDB credentials.');
  }

  const password = Buffer.from(encodedPassword, 'base64').toString('utf8');
  return `mongodb://${encodeURIComponent(Buffer.from(username, 'base64').toString('utf8'))}:${encodeURIComponent(password)}@localhost:27017/restaurant_integration?authSource=admin`;
}

const MONGO_URI = process.env.INTEGRATION_TEST_MONGO_URI
  || getLocalKubernetesMongoUri();
const TEST_PASSWORD = 'IntegrationTest123';

let server;
let baseUrl;

/**
 * Sends a JSON request to the in-process Express application.
 *
 * The request crosses the real HTTP adapter, Express router, middleware,
 * controller, service and Mongoose model layers without contacting the
 * externally running backend used by the system tests.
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

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const responseText = await response.text();
  const payload = responseText ? JSON.parse(responseText) : null;

  assert.equal(
    response.status,
    expectedStatus,
    `${method} ${path} returned ${response.status}: ${JSON.stringify(payload)}`
  );

  return payload;
}

function createTestUser(label) {
  return {
    firstName: 'Integration',
    lastName: `${label} Tester`,
    email: `integration-${label.toLowerCase()}-${crypto.randomUUID()}@test.local`,
    phone: '+36309991001',
    password: TEST_PASSWORD,
  };
}

async function registerAndLogin(label) {
  const user = createTestUser(label);
  const registration = await requestJson('/auth/register', {
    expectedStatus: 201,
    method: 'POST',
    body: user,
  });
  const session = await requestJson('/auth/login', {
    expectedStatus: 200,
    method: 'POST',
    body: {
      email: user.email,
      password: user.password,
      rememberMe: false,
    },
  });

  return {
    user,
    userId: String(registration.id),
    token: session.token,
  };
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

/**
 * Selects an available slot from the initialized database through the real
 * availability route.
 */
async function findAvailableSlot() {
  const restaurants = await requestJson('/restaurants', { expectedStatus: 200 });

  for (let dayOffset = 1; dayOffset <= 14; dayOffset += 1) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + dayOffset);
    const dateOnly = formatDateOnly(date);

    for (const restaurant of restaurants) {
      const availability = await requestJson(
        `/restaurants/${restaurant.id}/booking-availability?date=${dateOnly}&partySize=1`,
        { expectedStatus: 200 }
      );
      const slot = availability.slots.find(candidate => candidate.isAvailable);

      if (slot) {
        return {
          restaurant,
          date: dateOnly,
          slot,
        };
      }
    }
  }

  assert.fail('The integration seed does not contain an available booking slot.');
}

function getReservationOperationCount(exposition, operation, outcome) {
  const metricLine = exposition.split('\n').find(line => (
    line.startsWith('restaurant_reservation_operations_total{')
    && line.includes(`operation="${operation}"`)
    && line.includes(`outcome="${outcome}"`)
  ));

  return metricLine
    ? Number(metricLine.slice(metricLine.lastIndexOf('}') + 1).trim())
    : 0;
}

before(async () => {
  await mongoose.connect(MONGO_URI);
  await initializeDatabase();

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close(error => (error ? reject(error) : resolve()));
    });
  }

  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

/**
 * Verifies that the real application factory, API router and seeded Mongoose
 * collection expose a consistent health and catalog response.
 */
test('integrates the Express application with seeded catalog persistence', async () => {
  const health = await requestJson('/health', { expectedStatus: 200 });
  const readiness = await requestJson('/health/ready', { expectedStatus: 200 });
  const pagedRestaurants = await requestJson('/restaurants?limit=50', { expectedStatus: 200 });
  const restaurantCount = await Restaurant.countDocuments({});

  assert.equal(health.status, 'ok');
  assert.equal(readiness.checks.database, 'connected');
  assert.equal(pagedRestaurants.total, restaurantCount);
  assert.equal(pagedRestaurants.items.length, restaurantCount);
  assert.ok(pagedRestaurants.items.length >= 10);
  assert.ok(pagedRestaurants.items.every(restaurant => restaurant.id && restaurant.name));
});

/**
 * Verifies that registration and login use the same real User model and
 * authentication service state through the in-process API.
 */
test('integrates registration, password persistence and login', async () => {
  const session = await registerAndLogin('Authentication');
  const persistedUser = await User.findById(session.userId).lean();

  assert.ok(persistedUser);
  assert.equal(persistedUser.email, session.user.email);
  assert.equal(persistedUser.role, 'user');
  assert.notEqual(persistedUser.passwordHash, session.user.password);
  assert.equal(typeof session.token, 'string');
  assert.ok(session.token.length > 0);
});

/**
 * Verifies that the preferences route, dietary flag collection and User model
 * persist and return one consistent preference representation.
 */
test('integrates preference routes with restaurant and dietary flag persistence', async () => {
  const session = await registerAndLogin('Preferences');
  const restaurants = await requestJson('/restaurants', { expectedStatus: 200 });
  const flags = await requestJson('/user/preferences', {
    expectedStatus: 200,
    token: session.token,
  });
  const allergy = flags.allFlags.find(flag => flag.type === 'allergy');
  const sensitivity = flags.allFlags.find(flag => flag.type === 'sensitivity');

  assert.ok(allergy);
  assert.ok(sensitivity);
  assert.ok(await DietaryFlag.exists({ _id: allergy.id }));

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

  const persistedUser = await User.findById(session.userId).lean();
  const reloaded = await requestJson('/user/preferences', {
    expectedStatus: 200,
    token: session.token,
  });

  assert.deepEqual(reloaded.favoriteRestaurantIds, [restaurants[0].id]);
  assert.deepEqual(reloaded.allergyFlagIds, [allergy.id]);
  assert.deepEqual(reloaded.sensitivityFlagIds, [sensitivity.id]);
  assert.deepEqual(
    persistedUser.preferences.favoriteRestaurantIds.map(String),
    [restaurants[0].id]
  );
});

/**
 * Verifies the booking controller, capacity service and reservation model as
 * one persistence boundary, including capacity release after cancellation.
 */
test('integrates reservation persistence with capacity reservation and release', async () => {
  const session = await registerAndLogin('Reservation');
  const selectedSlot = await findAvailableSlot();
  const metricsBefore = await metrics.getMetrics();
  const createSuccessBefore = getReservationOperationCount(
    metricsBefore,
    'create',
    'success'
  );
  const cancelSuccessBefore = getReservationOperationCount(
    metricsBefore,
    'cancel',
    'success'
  );
  const before = await CapacitySlot.findOne({
    restaurantId: selectedSlot.restaurant.id,
    slotStart: selectedSlot.slot.slotStart,
  }).lean();
  const beforeReservedGuests = Number(before?.reservedGuests || 0);

  const reservation = await requestJson('/reservations', {
    expectedStatus: 201,
    method: 'POST',
    token: session.token,
    body: {
      restaurantId: selectedSlot.restaurant.id,
      customerLastName: session.user.lastName,
      customerFirstName: session.user.firstName,
      customerEmail: session.user.email,
      customerPhone: session.user.phone,
      partySize: 1,
      startAt: selectedSlot.slot.slotStart,
      endAt: selectedSlot.slot.slotEnd,
      preferences: { seatingArea: 'any' },
    },
  });

  const persistedReservation = await Reservation.findById(reservation.id).lean();
  const afterCreate = await CapacitySlot.findOne({
    restaurantId: selectedSlot.restaurant.id,
    slotStart: selectedSlot.slot.slotStart,
  }).lean();

  assert.equal(String(persistedReservation.userId), session.userId);
  assert.equal(persistedReservation.status, 'active');
  assert.equal(afterCreate.reservedGuests, beforeReservedGuests + 1);

  await requestJson(`/reservations/${reservation.id}/cancel`, {
    expectedStatus: 200,
    method: 'POST',
    token: session.token,
    body: {
      password: session.user.password,
      reason: 'Integration test cleanup.',
    },
  });

  const persistedAfterCancel = await Reservation.findById(reservation.id).lean();
  const afterCancel = await CapacitySlot.findOne({
    restaurantId: selectedSlot.restaurant.id,
    slotStart: selectedSlot.slot.slotStart,
  }).lean();

  assert.equal(persistedAfterCancel.status, 'cancelled');
  assert.equal(afterCancel.reservedGuests, beforeReservedGuests);

  const metricsAfter = await metrics.getMetrics();
  assert.equal(
    getReservationOperationCount(metricsAfter, 'create', 'success'),
    createSuccessBefore + 1
  );
  assert.equal(
    getReservationOperationCount(metricsAfter, 'cancel', 'success'),
    cancelSuccessBefore + 1
  );
});

/**
 * Verifies that the admin route writes capacity slots through the real
 * managed-restaurant authorization and Mongoose persistence layers.
 */
test('integrates administrator capacity management with persisted slots', async () => {
  const adminSession = await requestJson('/auth/login', {
    expectedStatus: 200,
    method: 'POST',
    body: {
      email: process.env.SYSTEM_TEST_ADMIN_EMAIL || 'admin@restauranthub.com',
      password: process.env.SYSTEM_TEST_ADMIN_PASSWORD || 'Admin123',
      rememberMe: false,
    },
  });
  const managedRestaurant = await requestJson('/admin/my-restaurant', {
    expectedStatus: 200,
    token: adminSession.token,
  });
  const start = new Date();
  start.setDate(start.getDate() + 10);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + (2 * 60 * 60 * 1000));

  const result = await requestJson('/admin/my-capacity-slots/bulk', {
    expectedStatus: 200,
    method: 'POST',
    token: adminSession.token,
    body: {
      startAt: formatLocalDateTime(start),
      endAt: formatLocalDateTime(end),
      isOpen: true,
    },
  });
  const persistedSlots = await CapacitySlot.find({
    restaurantId: managedRestaurant.item.id,
    slotStart: { $gte: start, $lt: end },
  }).lean();

  assert.equal(result.slotCount, 2);
  assert.equal(persistedSlots.length, 2);
  assert.ok(persistedSlots.every(slot => slot.isOpen === true));
});
