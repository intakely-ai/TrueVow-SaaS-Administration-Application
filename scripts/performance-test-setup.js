/**
 * Performance Testing Setup
 * 
 * Creates performance test configuration and initial tests
 */

const fs = require('fs');
const path = require('path');

// Create k6 performance test config
const k6Config = `import http from 'k6/http';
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
      'Authorization': \`Bearer \${API_KEY}\`,
    },
  };

  // Test GET /api/v1/tenants
  const tenantsRes = http.get(\`\${BASE_URL}/api/v1/tenants?limit=10&offset=0\`, params);
  check(tenantsRes, {
    'tenants status is 200': (r) => r.status === 200,
    'tenants response time < 200ms': (r) => r.timings.duration < 200,
  }) || errorRate.add(1);

  // Test GET /api/v1/leads
  const leadsRes = http.get(\`\${BASE_URL}/api/v1/leads?limit=10&offset=0\`, params);
  check(leadsRes, {
    'leads status is 200': (r) => r.status === 200,
    'leads response time < 200ms': (r) => r.timings.duration < 200,
  }) || errorRate.add(1);

  sleep(1);
}
`;

// Create Artillery config
const artilleryConfig = `config:
  target: 'http://localhost:3000'
  phases:
    - duration: 60
      arrivalRate: 10
      name: "Warm up"
    - duration: 300
      arrivalRate: 50
      name: "Sustained load"
    - duration: 60
      arrivalRate: 100
      name: "Spike test"
  defaults:
    headers:
      Content-Type: 'application/json'
      Authorization: 'Bearer \${API_KEY}'
scenarios:
  - name: "API Load Test"
    flow:
      - get:
          url: "/api/v1/tenants?limit=10&offset=0"
          expect:
            - statusCode: 200
            - contentType: json
      - think: 1
      - get:
          url: "/api/v1/leads?limit=10&offset=0"
          expect:
            - statusCode: 200
            - contentType: json
`;

// Create performance test script
const perfTestScript = `/**
 * Performance Test Runner
 * 
 * Runs performance tests using k6 or Artillery
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || '';

console.log('🚀 Starting Performance Tests...\n');
console.log(\`Base URL: \${BASE_URL}\n\`);

// Check if k6 is installed
try {
  execSync('k6 version', { stdio: 'ignore' });
  console.log('✅ k6 found, running k6 tests...\n');
  
  execSync(\`k6 run --env BASE_URL=\${BASE_URL} --env API_KEY=\${API_KEY} tests/performance/load-test.js\`, {
    stdio: 'inherit',
  });
} catch (error) {
  console.log('⚠️  k6 not found, trying Artillery...\n');
  
  try {
    execSync('artillery --version', { stdio: 'ignore' });
    console.log('✅ Artillery found, running Artillery tests...\n');
    
    execSync(\`artillery run --target \${BASE_URL} tests/performance/artillery-config.yml\`, {
      stdio: 'inherit',
      env: { ...process.env, API_KEY },
    });
  } catch (error2) {
    console.log('❌ Neither k6 nor Artillery found. Please install one:');
    console.log('   npm install -g k6');
    console.log('   OR');
    console.log('   npm install -g artillery\n');
    process.exit(1);
  }
}
`;

// Create performance test directory structure
const perfDir = path.join(process.cwd(), 'tests', 'performance');
if (!fs.existsSync(perfDir)) {
  fs.mkdirSync(perfDir, { recursive: true });
}

// Write config files
fs.writeFileSync(path.join(perfDir, 'load-test.js'), k6Config);
fs.writeFileSync(path.join(perfDir, 'artillery-config.yml'), artilleryConfig);
fs.writeFileSync(path.join(perfDir, 'run-tests.js'), perfTestScript);

console.log('✅ Performance test setup complete!');
console.log('   Created: tests/performance/load-test.js');
console.log('   Created: tests/performance/artillery-config.yml');
console.log('   Created: tests/performance/run-tests.js');
console.log('\n📝 To run performance tests:');
console.log('   npm run test:performance');

