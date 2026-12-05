import http from 'k6/http';
import { check } from 'k6';
import { Rate } from 'k6/metrics';

const target = __ENV.TARGET_URL;
const phase = __ENV.LOAD_PHASE || 'baseline';
const businessSuccess = new Rate('business_success');
if (!target) {
  throw new Error('TARGET_URL is required and must point to the local dev backend.');
}

if (!/^http:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal):7401\/api\/?$/.test(target)) {
  throw new Error('The load test only permits the local restaurant dev API at port 7401.');
}

export const options = {
  scenarios: {
    bookingAvailability: {
      executor: 'constant-arrival-rate',
      rate: 3,
      timeUnit: '1s',
      duration: '60s',
      preAllocatedVUs: 10,
      maxVUs: 15,
      gracefulStop: '5s',
    },
  },
  thresholds: {
    business_success: ['rate>0.99'],
    'http_req_duration{phase:load}': ['p(95)<1000'],
    'http_req_failed{phase:load}': ['rate<0.01'],
    dropped_iterations: ['count==0'],
  },
};

function localDateAfterDays(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function readJson(response) {
  try {
    return response.json();
  } catch {
    return null;
  }
}

function targetUrl(restaurantId, date) {
  return `${target}/restaurants/${encodeURIComponent(restaurantId)}`
    + `/booking-availability?date=${date}&partySize=1`;
}

function isValidTarget(restaurantId, date) {
  if (
    typeof restaurantId !== 'string'
    || restaurantId.length === 0
    || restaurantId.length > 128
    || !/^[A-Za-z0-9_-]+$/.test(restaurantId)
    || typeof date !== 'string'
    || !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const parsedDate = Date.parse(`${date}T00:00:00.000Z`);
  return Number.isFinite(parsedDate)
    && new Date(parsedDate).toISOString().slice(0, 10) === date;
}

function verifyTargetIsAvailable(restaurantId, date) {
  const response = http.get(targetUrl(restaurantId, date), {
    timeout: '3s',
    redirects: 0,
    tags: { name: 'setup-booking-availability', phase: 'setup' },
  });
  const body = readJson(response);
  if (
    response.status !== 200
    || !Array.isArray(body?.slots)
    || !body.slots.some(slot => slot.isAvailable === true)
  ) {
    throw new Error('Configured local booking-availability target is not available.');
  }
}

export function setup() {
  const configuredRestaurantId = __ENV.TARGET_RESTAURANT_ID;
  const configuredDate = __ENV.TARGET_BOOKING_DATE;
  if (Boolean(configuredRestaurantId) !== Boolean(configuredDate)) {
    throw new Error('TARGET_RESTAURANT_ID and TARGET_BOOKING_DATE must be provided together.');
  }

  if (configuredRestaurantId && !isValidTarget(configuredRestaurantId, configuredDate)) {
    throw new Error('The configured booking-availability target is invalid.');
  }

  if (configuredRestaurantId && phase !== 'outage') {
    verifyTargetIsAvailable(configuredRestaurantId, configuredDate);
  }

  if (configuredRestaurantId) {
    const selectedTarget = {
      restaurantId: configuredRestaurantId,
      date: configuredDate,
    };
    console.log(`RELIABILITY_TARGET_JSON=${JSON.stringify(selectedTarget)}`);
    return selectedTarget;
  }

  if (phase !== 'baseline') {
    throw new Error('Outage and recovery phases require the baseline target selection.');
  }

  const restaurantsResponse = http.get(`${target}/restaurants`, {
    timeout: '3s',
    redirects: 0,
    tags: { name: 'setup-restaurants', phase: 'setup' },
  });
  const restaurants = readJson(restaurantsResponse);
  if (restaurantsResponse.status !== 200 || !Array.isArray(restaurants) || restaurants.length === 0) {
    throw new Error('Local setup failed: the restaurant catalog is unavailable or empty.');
  }

  for (const restaurant of restaurants.slice(0, 5)) {
    if (typeof restaurant.id !== 'string' || restaurant.id.length === 0) {
      continue;
    }

    for (let dayOffset = 1; dayOffset <= 14; dayOffset += 1) {
      const date = localDateAfterDays(dayOffset);
      const url = targetUrl(restaurant.id, date);
      const response = http.get(url, {
        timeout: '3s',
        redirects: 0,
        tags: { name: 'setup-booking-availability', phase: 'setup' },
      });
      const body = readJson(response);
      if (
        response.status === 200
        && Array.isArray(body?.slots)
        && body.slots.some(slot => slot.isAvailable === true)
      ) {
        const selectedTarget = { restaurantId: restaurant.id, date };
        console.log(`RELIABILITY_TARGET_JSON=${JSON.stringify(selectedTarget)}`);
        return selectedTarget;
      }
    }
  }

  throw new Error('Local setup failed: no available booking slot found in the next 14 days.');
}

export default function (data) {
  const response = http.get(targetUrl(data.restaurantId, data.date), {
    timeout: '3s',
    redirects: 0,
    tags: { name: 'booking-availability', phase: 'load' },
  });
  const body = readJson(response);
  const succeeded = check(response, {
    'booking availability returned HTTP 200': result => result.status === 200,
    'booking availability returned a slots array': () => Array.isArray(body?.slots),
  });
  businessSuccess.add(succeeded);
}

export function handleSummary(data) {
  const value = (metric, key) => data.metrics[metric]?.values?.[key] ?? null;
  const summary = {
    recordedAt: new Date().toISOString(),
    phase,
    target: target.replace('host.docker.internal', '127.0.0.1'),
    targetSelection: __ENV.TARGET_RESTAURANT_ID && __ENV.TARGET_BOOKING_DATE
      ? {
        restaurantId: __ENV.TARGET_RESTAURANT_ID,
        date: __ENV.TARGET_BOOKING_DATE,
      }
      : null,
    workload: {
      operation: 'GET restaurant booking availability',
      targetIterationsPerSecond: 3,
      durationSeconds: 60,
      preAllocatedVUs: 10,
      maxVUs: 15,
      readOnly: true,
    },
    results: {
      iterations: value('iterations', 'count'),
      requests: value('http_reqs', 'count'),
      businessSuccessRate: value('business_success', 'rate'),
      requestFailureRate: value('http_req_failed{phase:load}', 'rate'),
      requestP95Milliseconds: value('http_req_duration{phase:load}', 'p(95)'),
      droppedIterations: value('dropped_iterations', 'count'),
    },
  };
  const resultPath = __ENV.RESULT_PATH;
  const output = { stdout: `${JSON.stringify(summary, null, 2)}\n` };
  if (resultPath) {
    output[resultPath] = `${JSON.stringify(summary, null, 2)}\n`;
  }
  return output;
}
