const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'observability-test-jwt-secret';
process.env.REFRESH_TOKEN_PEPPER = process.env.REFRESH_TOKEN_PEPPER || 'observability-test-refresh-pepper';

const createApp = require('../app');
const { createObservabilityMiddleware } = require('../middlewares/observability.middleware');
const { createMetricsServer } = require('../services/metrics-server.service');
const { createMetricsService } = require('../services/metrics.service');

function createResponse(statusCode = 200) {
  const headers = {};
  let finishHandler;

  return {
    headers,
    locals: {},
    statusCode,
    setHeader(name, value) {
      headers[name] = value;
    },
    once(event, handler) {
      if (event === 'finish') {
        finishHandler = handler;
      }
    },
    finish() {
      finishHandler();
    },
  };
}

function runMiddleware({ metrics, req, res, logger = () => {} }) {
  const middleware = createObservabilityMiddleware({ metrics, logger });
  middleware(req, res, () => {});
}

test('records route templates and emits logs without request URLs or identifiers', async () => {
  const metrics = createMetricsService();
  const logEntries = [];
  const req = {
    method: 'GET',
    baseUrl: '/api',
    route: { path: '/restaurants/:restaurantId' },
    originalUrl: '/api/restaurants/private-id?email=private@example.test',
  };
  const res = createResponse();

  runMiddleware({
    metrics,
    req,
    res,
    logger: (...entry) => logEntries.push(entry),
  });
  res.finish();

  const exposition = await metrics.getMetrics();
  const serializedLogs = JSON.stringify(logEntries);

  assert.match(res.headers['X-Request-ID'], /^[0-9a-f-]{36}$/);
  assert.match(exposition, /route="\/api\/restaurants\/:restaurantId"/);
  assert.match(exposition, /restaurant_api_requests_total\{[^}]*status_class="2xx"[^}]*\} 1/);
  assert.match(exposition, /restaurant_api_request_duration_seconds_bucket_total\{[^}]*status_class="2xx"[^}]*le="\+Inf"[^}]*\} 1/);
  assert.match(exposition, /restaurant_sli_api_requests_under_1s_total\{service="restaurant-backend"\} 1/);
  assert.doesNotMatch(serializedLogs, /private-id|private@example\.test/);
  assert.equal(logEntries[0][1], 'http_request_completed');
});

test('preinitializes SLI counters so Prometheus can observe the first event', async () => {
  const metrics = createMetricsService();
  const exposition = await metrics.getMetrics();

  assert.match(exposition, /restaurant_api_requests_total\{[^}]*status_class="2xx"[^}]*\} 0/);
  assert.match(exposition, /restaurant_api_requests_total\{[^}]*status_class="4xx"[^}]*\} 0/);
  assert.match(exposition, /restaurant_api_request_duration_seconds_bucket_total\{[^}]*status_class="2xx"[^}]*le="\+Inf"[^}]*\} 0/);
  assert.match(exposition, /restaurant_sli_api_requests_under_1s_total\{service="restaurant-backend"\} 0/);
  assert.match(exposition, /restaurant_reservation_operations_total\{[^}]*operation="create"[^}]*outcome="success"[^}]*\} 0/);
});

test('counts API client errors for traffic but excludes them from the SLI', async () => {
  const metrics = createMetricsService();
  const clientError = createResponse(400);
  runMiddleware({
    metrics,
    req: {
      method: 'GET',
      baseUrl: '/api',
      route: { path: '/restaurants' },
    },
    res: clientError,
  });
  clientError.finish();

  const healthCheck = createResponse(200);
  runMiddleware({
    metrics,
    req: {
      method: 'GET',
      baseUrl: '/api',
      route: { path: '/health' },
    },
    res: healthCheck,
  });
  healthCheck.finish();

  const exposition = await metrics.getMetrics();
  assert.match(exposition, /restaurant_api_requests_total\{[^}]*status_class="2xx"[^}]*\} 0/);
  assert.match(exposition, /restaurant_api_requests_total\{[^}]*status_class="4xx"[^}]*\} 1/);
  assert.match(exposition, /restaurant_api_requests_total\{[^}]*status_class="5xx"[^}]*\} 0/);
  assert.match(exposition, /restaurant_api_request_duration_seconds_bucket_total\{[^}]*status_class="2xx"[^}]*le="\+Inf"[^}]*\} 0/);
  assert.match(exposition, /restaurant_sli_api_requests_under_1s_total\{service="restaurant-backend"\} 0/);
});

test('counts expected reservation rejections separately from operation errors', async () => {
  const metrics = createMetricsService();
  const logEntries = [];
  const successfulResponse = createResponse(201);
  runMiddleware({
    metrics,
    req: {
      method: 'POST',
      baseUrl: '/api',
      route: { path: '/reservations' },
    },
    res: successfulResponse,
  });
  successfulResponse.finish();

  const rejectedResponse = createResponse(409);

  runMiddleware({
    metrics,
    req: {
      method: 'POST',
      baseUrl: '/api',
      route: { path: '/reservations' },
    },
    res: rejectedResponse,
  });
  rejectedResponse.finish();

  const failedResponse = createResponse(400);
  failedResponse.locals.observabilityOutcome = 'error';
  runMiddleware({
    metrics,
    req: {
      method: 'POST',
      baseUrl: '/api',
      route: { path: '/reservations/:reservationId/cancel' },
    },
    res: failedResponse,
    logger: (...entry) => logEntries.push(entry),
  });
  failedResponse.finish();

  const exposition = await metrics.getMetrics();
  assert.match(exposition, /operation="create",outcome="success"/);
  assert.match(exposition, /operation="create",outcome="rejected"/);
  assert.match(exposition, /operation="cancel",outcome="error"/);
  assert.equal(logEntries[0][0], 'error');
});

test('normalizes uncommon HTTP methods to a bounded metrics label', async () => {
  const metrics = createMetricsService();
  const res = createResponse();

  runMiddleware({
    metrics,
    req: {
      method: 'CUSTOM',
      baseUrl: '/api',
      route: { path: '/health' },
    },
    res,
  });
  res.finish();

  const exposition = await metrics.getMetrics();
  assert.match(exposition, /method="OTHER"/);
  assert.doesNotMatch(exposition, /method="CUSTOM"/);
});

test('serves metrics only on the dedicated metrics endpoint', async () => {
  const metrics = createMetricsService();
  metrics.setDatabaseConnected(true);
  const server = createMetricsServer({ metrics, logger: () => {} });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    const address = server.address();
    const metricsResponse = await fetch(`http://127.0.0.1:${address.port}/metrics`);
    const exposition = await metricsResponse.text();
    const appPathResponse = await fetch(`http://127.0.0.1:${address.port}/api/health`);

    assert.equal(metricsResponse.status, 200);
    assert.match(exposition, /restaurant_database_connection_status/);
    assert.match(exposition, /restaurant_database_connection_status\{service="restaurant-backend"\} 1/);
    assert.equal(appPathResponse.status, 404);
  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => (error ? reject(error) : resolve()));
    });
  }
});

test('readiness reports a disconnected database while liveness stays available', async () => {
  assert.equal(mongoose.connection.readyState, 0);
  const server = http.createServer(createApp());
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}/api`;
    const readiness = await fetch(`${baseUrl}/health/ready`);
    const readinessBody = await readiness.json();
    const liveness = await fetch(`${baseUrl}/health`);

    assert.equal(readiness.status, 503);
    assert.equal(readinessBody.checks.database, 'disconnected');
    assert.equal(liveness.status, 200);
  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => (error ? reject(error) : resolve()));
    });
  }
});
