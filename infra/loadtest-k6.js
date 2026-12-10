/**
 * Eventra — k6 Load Test (Demo Load Balancing + Anti-Oversold)
 *
 * Cara menjalankan:
 *   k6 run -e BASE_URL=http://eventra-alb-xxxx.ap-southeast-2.elb.amazonaws.com infra/loadtest-k6.js
 *
 * Opsional (untuk demo war tiket anti-oversold ke event tertentu):
 *   k6 run -e BASE_URL=http://<ALB_DNS> -e EVENT_ID=2 infra/loadtest-k6.js
 */
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const EVENT_ID = __ENV.EVENT_ID || '';

const servedWeb1 = new Counter('served_by_web1');
const servedWeb2 = new Counter('served_by_web2');
const servedOther = new Counter('served_by_other');
const regSuccess = new Counter('reg_registered');
const regWaitlist = new Counter('reg_waitlist');

export const options = {
  scenarios: {
    browse_load_balance: {
      executor: 'constant-vus',
      vus: 50,
      duration: '20s',
      exec: 'browseEvents',
    },
    ...(EVENT_ID
      ? {
          war_tiket_concurrency: {
            executor: 'per-vu-iterations',
            vus: 100,
            iterations: 1,
            startTime: '5s',
            exec: 'warTiket',
          },
        }
      : {}),
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.02'],
  },
};

function trackServer(res) {
  const host = (res.headers['X-Served-By'] || '').toLowerCase();
  if (host.includes('web-1')) servedWeb1.add(1);
  else if (host.includes('web-2')) servedWeb2.add(1);
  else servedOther.add(1);
}

export function browseEvents() {
  const res = http.get(`${BASE_URL}/api/events`);
  trackServer(res);
  check(res, {
    'GET /api/events status 200': (r) => r.status === 200,
    'has X-Served-By header': (r) => Boolean(r.headers['X-Served-By']),
  });
  sleep(0.3);
}

export function warTiket() {
  const uniqueEmail = `k6-vu-${__VU}-${Date.now()}@kampus.ac.id`;
  const registerUser = http.post(
    `${BASE_URL}/api/auth/register`,
    JSON.stringify({
      name: `Peserta LoadTest ${__VU}`,
      email: uniqueEmail,
      password: 'password123',
      nim: `24000${String(__VU).padStart(4, '0')}`,
      role: 'student',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  trackServer(registerUser);

  if (registerUser.status !== 201) return;

  const regRes = http.post(`${BASE_URL}/api/events/${EVENT_ID}/register`, null, {
    headers: { 'Content-Type': 'application/json' },
  });
  trackServer(regRes);

  if (regRes.status === 201) {
    const body = regRes.json();
    if (body?.registration?.status === 'registered') regSuccess.add(1);
    else if (body?.registration?.status === 'waitlist') regWaitlist.add(1);
  }

  check(regRes, {
    'war tiket handled cleanly (201)': (r) => r.status === 201,
  });
}
