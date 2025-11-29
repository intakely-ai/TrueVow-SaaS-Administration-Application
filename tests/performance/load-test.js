import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '2m', target: 100 },  // Ramp up to 100 users
    { duration: '5m', target: 100 },   // Stay at 100 users
    { duration: '2m', target: 200 },   // Ramp up to 200 users
    { duration: '5m', target: 200 },  // Stay at 200 users
    { duration: '2m', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<200'],  // 95% of requests should be below 200ms
    http_req_failed: ['rate<0.01'],    // Error rate should be less than 1%
    errors: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const API_KEY = __ENV.API_KEY || '';

export default function () {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
  };

  // Test GET /api/v1/tenants
  const tenantsRes = http.get(`${BASE_URL}/api/v1/tenants?limit=10&offset=0`, params);
  check(tenantsRes, {
    'tenants status is 200': (r) => r.status === 200,
    'tenants response time < 200ms': (r) => r.timings.duration < 200,
  }) || errorRate.add(1);

  // Test GET /api/v1/leads
  const leadsRes = http.get(`${BASE_URL}/api/v1/leads?limit=10&offset=0`, params);
  check(leadsRes, {
    'leads status is 200': (r) => r.status === 200,
    'leads response time < 200ms': (r) => r.timings.duration < 200,
  }) || errorRate.add(1);

  sleep(1);
}
