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

  router.post('/auth/register', authController.register);
  router.post('/auth/login', loginRateLimitMiddleware, authController.login);
  router.post('/auth/refresh', authController.refresh);
  router.post('/auth/logout', authController.logout);
  router.put('/auth/profile', requireAuth, authController.updateProfile);
  router.delete('/auth/profile', requireAuth, authController.deleteProfile);

  return router;
}

module.exports = {
  createAuthRouter,
};
