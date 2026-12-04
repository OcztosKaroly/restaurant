const { randomUUID } = require('node:crypto');
const { writeStructuredLog } = require('../services/structured-logger.service');

const HTTP_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']);

function resolveRouteLabel(req) {
  if (typeof req.route?.path !== 'string') {
    return 'unmatched';
  }

  return `${req.baseUrl || ''}${req.route.path}` || '/';
}

function normalizeMethod(method) {
  return HTTP_METHODS.has(method) ? method : 'OTHER';
}

function resolveReservationOperation(method, route) {
  if (method === 'POST' && route === '/api/reservations') {
    return 'create';
  }

  if (method === 'POST' && route === '/api/reservations/:reservationId/cancel') {
    return 'cancel';
  }

  return null;
}

function createObservabilityMiddleware({
  metrics,
  logger = writeStructuredLog,
}) {
  return function observeRequest(req, res, next) {
    const requestId = randomUUID();
    const startedAt = process.hrtime.bigint();
    res.setHeader('X-Request-ID', requestId);

    res.once('finish', () => {
      const statusCode = res.statusCode;
      const durationSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
      const route = resolveRouteLabel(req);
      const method = normalizeMethod(req.method);
      const statusClass = `${Math.floor(statusCode / 100)}xx`;

      metrics.recordHttpRequest({
        method,
        route,
        statusCode,
        durationSeconds,
      });

      if (route.startsWith('/api/') && !route.startsWith('/api/health')) {
        metrics.recordApiRequest({ statusCode, durationSeconds });
      }

      const operation = resolveReservationOperation(req.method, route);
      let operationOutcome;
      if (operation) {
        operationOutcome = res.locals.observabilityOutcome
          || (statusCode >= 500 ? 'error' : statusCode >= 400 ? 'rejected' : 'success');
        metrics.recordReservationOperation(operation, operationOutcome);
      }

      const level = statusCode >= 500 || operationOutcome === 'error'
        ? 'error'
        : statusCode >= 400
          ? 'warn'
          : 'info';
      logger(level, 'http_request_completed', {
        request_id: requestId,
        method,
        route,
        status_class: statusClass,
        duration_ms: Number((durationSeconds * 1000).toFixed(2)),
      });
    });

    next();
  };
}

module.exports = { createObservabilityMiddleware, resolveRouteLabel };
