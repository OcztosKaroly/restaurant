const assert = require('node:assert/strict');
const { test } = require('node:test');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'unit-test-jwt-secret';
process.env.REFRESH_TOKEN_PEPPER = 'unit-test-refresh-token-pepper';
process.env.REFRESH_COOKIE_NAME = 'restaurant_rt_test';

const { createAuthService } = require('../services/auth.service');

function createService() {
  return createAuthService({ User: {} });
}

/**
 * Verifies the application contract around password hashing and comparison.
 * The test covers a valid password, an incorrect password, and a malformed hash
 * without attempting to re-test bcrypt's internal algorithm.
 */
test('password verification accepts the correct password and rejects invalid input', async () => {
  const authService = createService();
  const password = 'correct-test-password';
  const passwordHash = await authService.hashPassword(password);

  assert.notEqual(passwordHash, password);
  assert.equal(await authService.verifyPassword(password, passwordHash), true);
  assert.equal(await authService.verifyPassword('wrong-test-password', passwordHash), false);
  assert.equal(await authService.verifyPassword('correct-test-password', 'not-a-bcrypt-hash'), false);
});

/**
 * Verifies that an authenticated session contains the claims and public user
 * fields required by the client and authorization middleware.
 */
test('issueAccessSession creates a token and maps the authenticated user', () => {
  const authService = createService();
  const user = {
    _id: 'user-123',
    role: 'user',
    email: 'user@example.test',
    firstName: 'Test',
    lastName: 'User',
    phone: '+3612345678',
  };

  const session = authService.issueAccessSession(user);
  const payload = jwt.verify(session.token, process.env.JWT_SECRET);

  assert.deepEqual(session.user, {
    id: 'user-123',
    firstName: 'Test',
    lastName: 'User',
    email: 'user@example.test',
    phone: '+3612345678',
    role: 'user',
  });
  assert.equal(payload.sub, 'user-123');
  assert.equal(payload.role, 'user');
  assert.equal(payload.email, 'user@example.test');
});

/**
 * Verifies that logout clears a refresh cookie with secure proxy-aware options.
 */
test('clearRefreshCookie preserves secure cookie settings behind an HTTPS proxy', () => {
  const authService = createService();
  let clearCookieCall;
  const response = {
    clearCookie(...args) {
      clearCookieCall = args;
    },
  };

  authService.clearRefreshCookie(response, {
    secure: false,
    headers: { 'x-forwarded-proto': 'https, http' },
  });

  assert.deepEqual(clearCookieCall, [
    'restaurant_rt_test',
    {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/api/auth',
    },
  ]);
});

/**
 * Verifies that refresh-token lookup uses the peppered hash and an expiry
 * constraint rather than querying with the raw token.
 */
test('findUserByRefreshToken queries the hashed token and expiry window', async () => {
  let query;
  const authService = require('../services/auth.service').createAuthService({
    User: {
      findOne(receivedQuery) {
        query = receivedQuery;
        return Promise.resolve({ _id: 'user-123' });
      },
    },
  });

  const result = await authService.findUserByRefreshToken('refresh-token');

  assert.deepEqual(result, { _id: 'user-123' });
  assert.equal(
    query.refreshTokenHash,
    crypto.createHmac('sha256', process.env.REFRESH_TOKEN_PEPPER)
      .update('refresh-token')
      .digest('hex')
  );
  assert.equal(query.refreshTokenExpiresAt.$gt instanceof Date, true);
});

/**
 * Verifies that an empty refresh token is rejected before any database query.
 */
test('findUserByRefreshToken ignores an empty token without querying the database', async () => {
  let queryCalled = false;
  const authService = require('../services/auth.service').createAuthService({
    User: {
      findOne() {
        queryCalled = true;
        return Promise.resolve(null);
      },
    },
  });

  assert.equal(await authService.findUserByRefreshToken(''), null);
  assert.equal(queryCalled, false);
});
