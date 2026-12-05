process.env.TZ = process.env.TZ || 'Europe/Budapest';

require('dotenv').config();
const { createMetricsServer } = require('./services/metrics-server.service');
const { metrics } = require('./services/metrics.service');
const mongoose = require('mongoose');
const createApp = require('./app');
const { ensureInitDataIfCompletelyEmpty } = require('./routes/api');
const { writeStructuredLog } = require('./services/structured-logger.service');

const app = createApp();
const PORT = process.env.PORT || 3000;
const METRICS_PORT = Number(process.env.METRICS_PORT || 9464);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/restaurant';

if (!Number.isInteger(METRICS_PORT) || METRICS_PORT < 1 || METRICS_PORT > 65535) {
  throw new RangeError('METRICS_PORT must be an integer between 1 and 65535.');
}

mongoose.connection.on('connected', () => {
  metrics.setDatabaseConnected(true);
  writeStructuredLog('info', 'mongodb_connected');
});

mongoose.connection.on('disconnected', () => {
  metrics.setDatabaseConnected(false);
  writeStructuredLog('warn', 'mongodb_disconnected');
});

mongoose.connect(MONGO_URI)
  .then(async () => {
    try {
      await ensureInitDataIfCompletelyEmpty();
    } catch (err) {
      writeStructuredLog('error', 'database_initialization_failed', {
        error_type: err instanceof Error ? err.name : 'UnknownError',
      });
    }
  })
  .catch(err => {
    metrics.setDatabaseConnected(false);
    writeStructuredLog('error', 'mongodb_connection_failed', {
      error_type: err instanceof Error ? err.name : 'UnknownError',
    });
  });

const appServer = app.listen(PORT, () => {
  writeStructuredLog('info', 'http_server_started', { port: PORT });
});
const metricsServer = createMetricsServer({ metrics });

metricsServer.on('error', error => {
  writeStructuredLog('error', 'metrics_server_failed', {
    error_type: error instanceof Error ? error.name : 'UnknownError',
  });
  appServer.close(() => {
    mongoose.disconnect().finally(() => {
      process.exitCode = 1;
    });
  });
});

metricsServer.listen(METRICS_PORT, '0.0.0.0', () => {
  writeStructuredLog('info', 'metrics_server_started', { port: METRICS_PORT });
});
