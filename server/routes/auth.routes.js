const express = require('express');
const { createAuthService } = require('../services/auth.service');
const { createAuthController } = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { createLoginRateLimitMiddleware } = require('../middlewares/login-rate-limit.middleware');

function createAuthRouter({ mongoose, User, Reservation, cleanText, EMAIL_PATTERN, PHONE_PATTERN, PASSWORD_PATTERN }) {
  const router = express.Router();

  const authService = createAuthService({ User });
  const authController = createAuthController({
    mongoose,
    User,
    Reservation,
    authService,
    cleanText,
    EMAIL_PATTERN,
    PHONE_PATTERN,
    PASSWORD_PATTERN,
  });

  const loginRateLimitMiddleware = createLoginRateLimitMiddleware();
  const refreshRateLimitMiddleware = createLoginRateLimitMiddleware({
    maxAttemptsEnv: 'REFRESH_RATE_LIMIT_MAX_ATTEMPTS',
    windowMsEnv: 'REFRESH_RATE_LIMIT_WINDOW_MS',
    blockMsEnv: 'REFRESH_RATE_LIMIT_BLOCK_MS',
    staleEntryMsEnv: 'REFRESH_RATE_LIMIT_STALE_ENTRY_MS',
    cleanupEveryRequestsEnv: 'REFRESH_RATE_LIMIT_CLEANUP_EVERY',
    defaultMaxAttempts: 60,
    defaultWindowMs: 60 * 1000,
    defaultBlockMs: 60 * 1000,
    defaultStaleEntryMs: 2 * 60 * 1000,
    defaultCleanupEveryRequests: 200,
    errorMessage: 'Túl sok munkamenet-frissítési kérés erről az IP címről. Próbáld meg később.',
  });

  router.post('/auth/register', authController.register);
  router.post('/auth/login', loginRateLimitMiddleware, authController.login);
  router.post('/auth/refresh', refreshRateLimitMiddleware, authController.refresh);
  router.post('/auth/logout', authController.logout);
  router.put('/auth/profile', requireAuth, authController.updateProfile);
  router.delete('/auth/profile', requireAuth, authController.deleteProfile);

  return router;
}

module.exports = {
  createAuthRouter,
};
