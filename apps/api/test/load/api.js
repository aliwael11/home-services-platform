// k6 load test (NFR-PERF-01): p95 under 300 ms for reads and 500 ms for writes.
// Run it with ./test/load/run.sh, never against staging or real data.
import { check } from 'k6';
import crypto from 'k6/crypto';
import encoding from 'k6/encoding';
import http from 'k6/http';

const BASE = __ENV.BASE_URL;
if (!/^http:\/\/localhost:/.test(BASE)) throw new Error('Local API only');

const load = (rate, startTime, duration) => ({
  executor: 'constant-arrival-rate',
  rate,
  timeUnit: '1s',
  duration,
  startTime,
  preAllocatedVUs: 50,
  maxVUs: 200,
});

const ROUTES = [
  'catalog', 'service', 'slots', 'my orders', 'my order',
  'admin orders', 'admin search', 'admin summary', 'admin reports', 'book',
];

export const options = {
  scenarios: {
    normal: load(50, '0s', '25s'),
    busy: load(200, '27s', '20s'),
  },
  thresholds: {
    'http_req_duration{kind:read,scenario:normal}': ['p(95)<300'],
    'http_req_duration{kind:write,scenario:normal}': ['p(95)<500'],
    'http_req_duration{kind:read,scenario:busy}': ['p(95)<300'],
    'http_req_duration{kind:write,scenario:busy}': ['p(95)<500'],
    checks: ['rate>0.99'],
    // Always true: listing a route here makes k6 print its numbers.
    ...Object.fromEntries(
      ROUTES.map((r) => [`http_req_duration{route:${r}}`, ['p(95)<60000']]),
    ),
  },
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'],
};

const b64 = (o) => encoding.b64encode(JSON.stringify(o), 'rawurl');
function token(sub, role) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, role, iat: now, exp: now + 900 })}`;
  return `${body}.${crypto.hmac('sha256', __ENV.JWT_SECRET, body, 'base64rawurl')}`;
}
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const customerId = () =>
  `00000000-0000-7000-8000-${String(1 + Math.floor(Math.random() * 5000)).padStart(12, '0')}`;
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export function setup() {
  return {
    admin: token(__ENV.ADMIN_ID, 'ADMIN'),
    services: http.get(`${BASE}/services`).json('data'),
    cities: http.get(`${BASE}/cities`).json('data'),
  };
}

function send(route, method, path, { auth, body, headers } = {}) {
  const res = http.request(method, BASE + path, body ? JSON.stringify(body) : null, {
    headers: {
      'content-type': 'application/json',
      ...(auth ? { authorization: `Bearer ${auth}` } : {}),
      ...headers,
    },
    tags: { route, kind: method === 'GET' ? 'read' : 'write', name: route },
  });
  check(res, { 'status is 2xx': (r) => r.status >= 200 && r.status < 300 });
  return res;
}

export default function (data) {
  const n = Math.random() * 100;
  const admin = { auth: data.admin };
  if (n < 30) return send('catalog', 'GET', '/services');
  if (n < 42) return send('service', 'GET', `/services/${pick(data.services).id}`);
  if (n < 52) return send('slots', 'GET', `/time-slots?date=${inDays(3)}`);
  if (n < 72) {
    const auth = token(customerId(), 'CUSTOMER');
    const orders = send('my orders', 'GET', '/orders', { auth }).json('data');
    return send('my order', 'GET', `/orders/${pick(orders).id}`, { auth });
  }
  if (n < 80) return send('admin orders', 'GET', '/admin/orders?pageSize=50', admin);
  if (n < 85) return send('admin search', 'GET', `/admin/orders?q=${1000 + Math.floor(Math.random() * 4000)}`, admin);
  if (n < 91) return send('admin summary', 'GET', '/admin/orders/summary', admin);
  if (n < 94) return send('admin reports', 'GET', `/admin/stats?dateFrom=${inDays(-30)}&dateTo=${inDays(0)}`, admin);
  return send('book', 'POST', '/orders', {
    auth: token(customerId(), 'CUSTOMER'),
    headers: { 'idempotency-key': globalThis.crypto.randomUUID() },
    body: {
      serviceOptionId: pick(pick(data.services).options).id,
      address: { cityId: pick(data.cities).id, district: 'Load test' },
      scheduledDate: inDays(3),
      timeSlot: '10:00',
      paymentMethod: 'CASH',
    },
  });
}
