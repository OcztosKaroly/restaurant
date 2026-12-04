const {
  Counter,
  Gauge,
  Histogram,
  Registry,
  collectDefaultMetrics,
} = require('@prometheus-io/client');

const API_REQUEST_STATUS_CLASSES = new Set(['2xx', '3xx', '4xx', '5xx']);
const API_SLI_STATUS_CLASSES = new Set(['2xx', '3xx', '5xx']);
const API_REQUEST_DURATION_BUCKETS = ['0.05', '0.1', '0.25', '0.5', '1', '2.5', '5', '10'];
const RESERVATION_OPERATIONS = ['create', 'cancel'];
const RESERVATION_OUTCOMES = ['success', 'rejected', 'error'];

function createMetricsService() {
  const registry = new Registry();
  registry.setDefaultLabels({ service: 'restaurant-backend' });
  collectDefaultMetrics({ register: registry, prefix: 'restaurant_' });

  const httpRequests = new Counter({
    name: 'restaurant_http_requests_total',
    help: 'Total HTTP requests completed by the backend.',
    labelNames: ['method', 'route', 'status_class'],
    registers: [registry],
  });
  const httpRequestDuration = new Histogram({
    name: 'restaurant_http_request_duration_seconds',
    help: 'Duration of completed backend HTTP requests in seconds.',
    labelNames: ['method', 'route', 'status_class'],
    buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [registry],
  });
  const apiRequests = new Counter({
    name: 'restaurant_api_requests_total',
    help: 'API requests by status class, including client and business responses.',
    labelNames: ['status_class'],
    registers: [registry],
  });
  const apiSliRequestsUnderOneSecond = new Counter({
    name: 'restaurant_sli_api_requests_under_1s_total',
    help: 'Eligible API requests completed within one second for SLI calculation.',
    registers: [registry],
  });
  const apiRequestDurationBuckets = new Counter({
    name: 'restaurant_api_request_duration_seconds_bucket_total',
    help: 'Cumulative API request duration buckets for low-volume percentile display.',
    labelNames: ['status_class', 'le'],
    registers: [registry],
  });
  const reservationOperations = new Counter({
    name: 'restaurant_reservation_operations_total',
    help: 'Completed reservation create and cancellation operations by outcome.',
    labelNames: ['operation', 'outcome'],
    registers: [registry],
  });
  const databaseConnection = new Gauge({
    name: 'restaurant_database_connection_status',
    help: 'Whether the backend currently has an active MongoDB connection.',
    registers: [registry],
  });

  databaseConnection.set(0);
  for (const statusClass of API_REQUEST_STATUS_CLASSES) {
    apiRequests.inc({ status_class: statusClass }, 0);
  }
  apiSliRequestsUnderOneSecond.inc(0);
  for (const statusClass of API_SLI_STATUS_CLASSES) {
    for (const upperBound of [...API_REQUEST_DURATION_BUCKETS, '+Inf']) {
      apiRequestDurationBuckets.inc({ status_class: statusClass, le: upperBound }, 0);
    }
  }
  for (const operation of RESERVATION_OPERATIONS) {
    for (const outcome of RESERVATION_OUTCOMES) {
      reservationOperations.inc({ operation, outcome }, 0);
    }
  }

  return {
    contentType: registry.contentType,
    getMetrics: () => registry.metrics(),
    recordHttpRequest({ method, route, statusCode, durationSeconds }) {
      const labels = {
        method,
        route,
        status_class: `${Math.floor(statusCode / 100)}xx`,
      };
      httpRequests.inc(labels);
      httpRequestDuration.observe(labels, durationSeconds);
    },
    recordApiRequest({ statusCode, durationSeconds }) {
      const statusClass = `${Math.floor(statusCode / 100)}xx`;
      if (!API_REQUEST_STATUS_CLASSES.has(statusClass)) {
        return;
      }

      apiRequests.inc({ status_class: statusClass });
      if (API_SLI_STATUS_CLASSES.has(statusClass)) {
        for (const upperBound of API_REQUEST_DURATION_BUCKETS) {
          if (durationSeconds <= Number(upperBound)) {
            apiRequestDurationBuckets.inc({ status_class: statusClass, le: upperBound });
          }
        }
        apiRequestDurationBuckets.inc({ status_class: statusClass, le: '+Inf' });
        if (durationSeconds <= 1) {
          apiSliRequestsUnderOneSecond.inc();
        }
      }
    },
    recordReservationOperation(operation, outcome) {
      reservationOperations.inc({ operation, outcome });
    },
    setDatabaseConnected(connected) {
      databaseConnection.set(connected ? 1 : 0);
    },
  };
}

const metrics = createMetricsService();

module.exports = { createMetricsService, metrics };
