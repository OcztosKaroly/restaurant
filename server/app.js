const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { router: apiRouter } = require('./routes/api');
const { createObservabilityMiddleware } = require('./middlewares/observability.middleware');
const { metrics } = require('./services/metrics.service');

function resolveAllowedOrigins() {
  const configured = process.env.CLIENT_ORIGIN || 'http://localhost:4200';
  return configured
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
}

function resolveTrustProxySetting() {
  const raw = process.env.TRUST_PROXY;
  if (typeof raw !== 'string' || !raw.trim()) {
    return false;
  }

  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true') {
    return true;
  }

  if (normalized === 'false') {
    return false;
  }

  const numeric = Number.parseInt(normalized, 10);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return numeric;
  }

  return raw;
}

function createApp() {
  const app = express();
  const allowedOrigins = resolveAllowedOrigins();
  const trustProxySetting = resolveTrustProxySetting();

  if (trustProxySetting !== false) {
    app.set('trust proxy', trustProxySetting);
  }

  app.use(createObservabilityMiddleware({ metrics }));
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  }));
  app.use(cookieParser());
  app.use(express.json());
  app.use('/api', apiRouter);
  const path = require('path');
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  return app;
}

module.exports = createApp;
