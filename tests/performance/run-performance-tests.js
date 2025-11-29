/**
 * Performance Test Runner
 * 
 * Runs performance tests and generates reports
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.TEST_API_URL || process.env.BASE_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || '';

async function runTests() {
  console.log('🚀 Starting Performance Tests...\n');
  console.log(`Base URL: ${BASE_URL}\n`);

  // Create results directory
  const resultsDir = path.join(process.cwd(), 'tests', 'performance', 'results');
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }

  const results = {
    timestamp: new Date().toISOString(),
    baseUrl: BASE_URL,
    tests: [],
  };

  // Test scenarios
  const scenarios = [
    {
      name: 'GET /api/v1/tenants',
      url: `${BASE_URL}/api/v1/tenants?limit=10&offset=0`,
      method: 'GET',
    },
    {
      name: 'GET /api/v1/leads',
      url: `${BASE_URL}/api/v1/leads?limit=10&offset=0`,
      method: 'GET',
    },
    {
      name: 'GET /api/v1/tasks',
      url: `${BASE_URL}/api/v1/tasks`,
      method: 'GET',
    },
    {
      name: 'GET /api/v1/support/tickets',
      url: `${BASE_URL}/api/v1/support/tickets?limit=10`,
      method: 'GET',
    },
    {
      name: 'GET /api/v1/billing/invoices',
      url: `${BASE_URL}/api/v1/billing/invoices?limit=10`,
      method: 'GET',
    },
  ];

  console.log('📊 Running Performance Tests...\n');
  console.log('════════════════════════════════════════════════════════════\n');

  // Run simple performance test for each endpoint
  for (const scenario of scenarios) {
    console.log(`Testing: ${scenario.name}...`);
    
    const startTime = Date.now();
    let success = false;
    let error = null;
    let responseTime = null;
    let statusCode = null;

    try {
      // Use built-in fetch (Node 18+)
      const response = await fetch(scenario.url, {
        method: scenario.method,
        headers: {
          'Content-Type': 'application/json',
          ...(API_KEY && { 'Authorization': `Bearer ${API_KEY}` }),
        },
      });

      statusCode = response.status;
      responseTime = Date.now() - startTime;
      success = response.ok;

      if (!response.ok) {
        error = `HTTP ${response.status}`;
      }
    } catch (err) {
      responseTime = Date.now() - startTime;
      error = err.message;
      success = false;
    }

  const result = {
    name: scenario.name,
    url: scenario.url,
    method: scenario.method,
    success,
    statusCode,
    responseTime,
    error,
    timestamp: new Date().toISOString(),
  };

  results.tests.push(result);

  if (success) {
    console.log(`  ✅ Success: ${responseTime}ms (${statusCode})\n`);
  } else {
    console.log(`  ❌ Failed: ${error || 'Unknown error'}\n`);
  }
}

// Calculate summary
const successfulTests = results.tests.filter(t => t.success);
const failedTests = results.tests.filter(t => !t.success);
const avgResponseTime = successfulTests.length > 0
  ? successfulTests.reduce((sum, t) => sum + (t.responseTime || 0), 0) / successfulTests.length
  : 0;
const maxResponseTime = successfulTests.length > 0
  ? Math.max(...successfulTests.map(t => t.responseTime || 0))
  : 0;
const minResponseTime = successfulTests.length > 0
  ? Math.min(...successfulTests.map(t => t.responseTime || 0))
  : 0;

results.summary = {
  total: results.tests.length,
  successful: successfulTests.length,
  failed: failedTests.length,
  successRate: `${((successfulTests.length / results.tests.length) * 100).toFixed(1)}%`,
  avgResponseTime: `${avgResponseTime.toFixed(2)}ms`,
  maxResponseTime: `${maxResponseTime}ms`,
  minResponseTime: `${minResponseTime}ms`,
};

// Save results
const resultsFile = path.join(resultsDir, `performance-${Date.now()}.json`);
fs.writeFileSync(resultsFile, JSON.stringify(results, null, 2));

// Print summary
console.log('════════════════════════════════════════════════════════════\n');
console.log('📊 Performance Test Summary:\n');
console.log(`   Total Tests: ${results.summary.total}`);
console.log(`   ✅ Successful: ${results.summary.successful}`);
console.log(`   ❌ Failed: ${results.summary.failed}`);
console.log(`   Success Rate: ${results.summary.successRate}`);
console.log(`   Avg Response Time: ${results.summary.avgResponseTime}`);
console.log(`   Min Response Time: ${results.summary.minResponseTime}`);
console.log(`   Max Response Time: ${results.summary.maxResponseTime}`);
  console.log(`\n✅ Results saved to: ${resultsFile}\n`);

  // Check for performance issues
  const slowTests = successfulTests.filter(t => (t.responseTime || 0) > 1000);
  if (slowTests.length > 0) {
    console.log('⚠️  Performance Warnings:\n');
    slowTests.forEach(test => {
      console.log(`   ${test.name}: ${test.responseTime}ms (slow)`);
    });
    console.log('');
  }

  if (failedTests.length > 0) {
    console.log('❌ Failed Tests:\n');
    failedTests.forEach(test => {
      console.log(`   ${test.name}: ${test.error || 'Unknown error'}`);
    });
    console.log('');
  }
}

// Run tests
runTests().catch(console.error);

