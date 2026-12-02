import http from 'k6/http';
import { check } from 'k6';
import { Rate } from 'k6/metrics';
const success = new Rate('business_success');
const target = __ENV.TARGET_URL || 'http://api:8080/quotes/42';

// Órai feladat: a smoke profil helyett a FELADAT.md szerződése kell.
export const options = {
  scenarios: {
    steady: {
      executor: 'constant-arrival-rate',
      rate: 20,
      timeUnit: '1s',
      duration: '30s',
      preAllocatedVUs: 20,
      maxVUs: 40,
      gracefulStop: '5s',
    },
  },
  thresholds: {
    business_success: ['rate>0.99'],
    http_req_duration: ['p(95)<250'],
    dropped_iterations: ['count==0'],
  },
};

export default function () {
  const r = http.get(target, {
    timeout: '2s', redirects: 0, headers: {
      'X-Request-ID': `k6-${__VU}-${__ITER}`,
    }, tags: { name: 'quote' },
  });
  let body = null;
  try { body = r.json(); } catch (_) {}
  const ok = check(r, {
    'quote contract': (res) => res.status === 200 &&
      body !== null && body.quote_id === '42' &&
      body.amount_cents === 4200 && body.currency === 'EUR' &&
      res.headers['X-Request-ID'] === body.request_id,
  });
  success.add(ok);
}
export function handleSummary(data) {
  return { '/results/summary.json': JSON.stringify(data, null, 2) };
}
