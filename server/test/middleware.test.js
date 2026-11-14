const assert = require('node:assert/strict');
const { test } = require('node:test');

process.env.JWT_SECRET = 'unit-test-jwt-secret';

const { createLoginRateLimitMiddleware } = require('../middlewares/login-rate-limit.middleware');
const { createReservationLimitMiddleware } = require('../middlewares/reservation-limit.middleware');

function createResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function createTestLoginRateLimitMiddleware(options) {
  return createLoginRateLimitMiddleware({
    maxAttemptsEnv: 'RESTAURANT_TEST_LOGIN_RATE_LIMIT_MAX_ATTEMPTS',
    windowMsEnv: 'RESTAURANT_TEST_LOGIN_RATE_LIMIT_WINDOW_MS',
    blockMsEnv: 'RESTAURANT_TEST_LOGIN_RATE_LIMIT_BLOCK_MS',
    staleEntryMsEnv: 'RESTAURANT_TEST_LOGIN_RATE_LIMIT_STALE_ENTRY_MS',
    cleanupEveryRequestsEnv: 'RESTAURANT_TEST_LOGIN_RATE_LIMIT_CLEANUP_EVERY',
    ...options,
  });
}

/**
 * Verifies that repeated login attempts from the forwarded client IP are
 * blocked and receive a retry hint after the configured threshold.
 */
test('login rate limiter blocks after the configured number of attempts', () => {
  const middleware = createTestLoginRateLimitMiddleware({
    defaultMaxAttempts: 2,
    defaultBlockMs: 60_000,
    defaultCleanupEveryRequests: 100,
  });
  const request = {
    headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
    ip: '192.0.2.1',
  };
  let nextCalls = 0;

  middleware(request, createResponse(), () => { nextCalls += 1; });
  middleware(request, createResponse(), () => { nextCalls += 1; });
  const blockedResponse = createResponse();
  middleware(request, blockedResponse, () => { nextCalls += 1; });

  assert.equal(nextCalls, 2);
  assert.equal(blockedResponse.statusCode, 429);
  assert.equal(blockedResponse.headers['Retry-After'], '60');
});

/**
 * Verifies that the middleware exposes a per-client reset hook for successful
 * authentication or another authorized recovery path.
 */
test('login rate limiter can clear attempts for the current client', () => {
  const middleware = createTestLoginRateLimitMiddleware({
    defaultMaxAttempts: 1,
    defaultBlockMs: 60_000,
  });
  const request = {
    headers: {},
    ip: '192.0.2.2',
  };
  let nextCalls = 0;

  middleware(request, createResponse(), () => { nextCalls += 1; });
  request.clearLoginRateLimitAttempts();
  middleware(request, createResponse(), () => { nextCalls += 1; });

  assert.equal(nextCalls, 2);
});

/**
 * Verifies that an email at the active reservation limit is rejected with a
 * normalized lookup value and an actionable HTTP status.
 */
test('reservation limit middleware rejects an email at the active reservation limit', async () => {
  let query;
  const middleware = createReservationLimitMiddleware({
    limit: 3,
    Reservation: {
      countDocuments(receivedQuery) {
        query = receivedQuery;
        return Promise.resolve(3);
      },
    },
  });
  const response = createResponse();
  let nextCalled = false;

  await middleware(
    { body: { customerEmail: '  USER@Example.TEST ' } },
    response,
    () => { nextCalled = true; }
  );

  assert.equal(nextCalled, false);
  assert.equal(response.statusCode, 429);
  assert.equal(query['contact.email'], 'user@example.test');
  assert.equal(query.status, 'active');
  assert.equal(query.endAt.$gt instanceof Date, true);
});

/**
 * Verifies that requests without a customer email bypass the email-based
 * reservation counter without issuing an unnecessary database query.
 */
test('reservation limit middleware skips counting when no customer email is provided', async () => {
  let countCalled = false;
  const middleware = createReservationLimitMiddleware({
    Reservation: {
      countDocuments() {
        countCalled = true;
        return Promise.resolve(3);
      },
    },
  });
  let nextCalled = false;

  await middleware(
    { body: {} },
    createResponse(),
    () => { nextCalled = true; }
  );

  assert.equal(nextCalled, true);
  assert.equal(countCalled, false);
});
