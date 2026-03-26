const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { router: apiRouter } = require('./routes/api');

function resolveAllowedOrigins() {
  const configured = process.env.CLIENT_ORIGIN || 'http://localhost:4200';
  return configured
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
}

function createApp() {
  const app = express();
  const allowedOrigins = resolveAllowedOrigins();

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

  return app;
}

module.exports = createApp;
