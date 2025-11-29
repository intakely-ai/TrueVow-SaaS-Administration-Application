/**
 * Comprehensive Performance Test Suite
 * 
 * Tests API endpoints under load and measures performance
 */

const BASE_URL = process.env.TEST_API_URL || process.env.BASE_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || '';

// Test configuration
const CONFIG = {
  concurrentRequests: 10,
  requestsPerEndpoint: 50,
  timeout: 5000,
};

// Endpoints to test
const ENDPOINTS = [
  { name: 'GET /api/v1/tenants', url: `${BASE_URL}/api/v1/tenants?limit=10&offset=0`, method: 'GET' },
  { name: 'GET /api/v1/leads', url: `${BASE_URL}/api/v1/leads?limit=10&offset=0`, method: 'GET' },
  { name: 'GET /api/v1/tasks', url: `${BASE_URL}/api/v1/tasks`, method: 'GET' },
  { name: 'GET /api/v1/support/tickets', url: `${BASE_URL}/api/v1/support/tickets?limit=10`, method: 'GET' },
  { name: 'GET /api/v1/billing/invoices', url: `${BASE_URL}/api/v1/billing/invoices?limit=10`, method: 'GET' },
];

/**
 * Make a single request and measure performance
 */
async function makeRequest(endpoint: typeof ENDPOINTS[0]) {
  const startTime = process.hrtime.bigint();
  let success = false;
  let statusCode = null;
  let error = null;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CONFIG.timeout);

    const response = await fetch(endpoint.url, {
      method: endpoint.method,
      headers: {
        'Content-Type': 'application/json',
        ...(API_KEY && { 'Authorization': `Bearer ${API_KEY}` }),
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    statusCode = response.status;
    success = response.ok;

    if (!response.ok) {
      error = `HTTP ${response.status}`;
    }
  } catch (err: any) {
    error = err.name === 'AbortError' ? 'Timeout' : err.message;
    success = false;
  }

  const endTime = process.hrtime.bigint();
  const responseTime = Number(endTime - startTime) / 1_000_000; // Convert to milliseconds

  return {
    success,
    statusCode,
    responseTime,
    error,
  };
}

/**
 * Run load test for an endpoint
 */
async function runLoadTest(endpoint) {
  console.log(`\n📊 Testing: ${endpoint.name}`);
  console.log(`   URL: ${endpoint.url}`);
  console.log(`   Requests: ${CONFIG.requestsPerEndpoint} (${CONFIG.concurrentRequests} concurrent)\n`);

  const results = [];
  const batches = Math.ceil(CONFIG.requestsPerEndpoint / CONFIG.concurrentRequests);

  for (let batch = 0; batch < batches; batch++) {
    const batchSize = Math.min(
      CONFIG.concurrentRequests,
      CONFIG.requestsPerEndpoint - batch * CONFIG.concurrentRequests
    );

    const batchPromises = Array(batchSize)
      .fill(0)
      .map(() => makeRequest(endpoint));

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);

    // Progress indicator
    const completed = results.length;
    const progress = ((completed / CONFIG.requestsPerEndpoint) * 100).toFixed(1);
    process.stdout.write(`\r   Progress: ${completed}/${CONFIG.requestsPerEndpoint} (${progress}%)`);
  }

  console.log('\n');

  // Calculate statistics
  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);
  const responseTimes = successful.map(r => r.responseTime);

  const stats = {
    total: results.length,
    successful: successful.length,
    failed: failed.length,
    successRate: `${((successful.length / results.length) * 100).toFixed(1)}%`,
    avgResponseTime: responseTimes.length > 0
      ? `${(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(2)}ms`
      : 'N/A',
    minResponseTime: responseTimes.length > 0
      ? `${Math.min(...responseTimes).toFixed(2)}ms`
      : 'N/A',
    maxResponseTime: responseTimes.length > 0
      ? `${Math.max(...responseTimes).toFixed(2)}ms`
      : 'N/A',
    p50: responseTimes.length > 0
      ? `${percentile(responseTimes, 50).toFixed(2)}ms`
      : 'N/A',
    p95: responseTimes.length > 0
      ? `${percentile(responseTimes, 95).toFixed(2)}ms`
      : 'N/A',
    p99: responseTimes.length > 0
      ? `${percentile(responseTimes, 99).toFixed(2)}ms`
      : 'N/A',
  };

  // Print results
  console.log(`   ✅ Success: ${stats.successful}/${stats.total} (${stats.successRate})`);
  console.log(`   ⏱️  Avg Response: ${stats.avgResponseTime}`);
  console.log(`   📊 P50: ${stats.p50} | P95: ${stats.p95} | P99: ${stats.p99}`);
  console.log(`   📈 Min: ${stats.minResponseTime} | Max: ${stats.maxResponseTime}`);

  if (failed.length > 0) {
    console.log(`   ❌ Failed: ${failed.length}`);
    const errorCounts: Record<string, number> = {};
    failed.forEach(f => {
      const key = f.error || 'Unknown';
      errorCounts[key] = (errorCounts[key] || 0) + 1;
    });
    Object.entries(errorCounts).forEach(([error, count]) => {
      console.log(`      - ${error}: ${count}`);
    });
  }

  // Performance warnings
  const avgTime = responseTimes.length > 0
    ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
    : 0;

  if (avgTime > 500) {
    console.log(`   ⚠️  WARNING: Average response time (${avgTime.toFixed(2)}ms) exceeds 500ms`);
  }

  if (stats.successRate < '95%') {
    console.log(`   ⚠️  WARNING: Success rate (${stats.successRate}) below 95%`);
  }

  return {
    endpoint: endpoint.name,
    ...stats,
    results,
  };
}

/**
 * Calculate percentile
 */
function percentile(arr: number[], p: number): number {
  const sorted = [...arr].sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

/**
 * Main test runner
 */
async function runPerformanceTests() {
  console.log('🚀 Starting Comprehensive Performance Tests...\n');
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Configuration:`);
  console.log(`  - Concurrent Requests: ${CONFIG.concurrentRequests}`);
  console.log(`  - Requests Per Endpoint: ${CONFIG.requestsPerEndpoint}`);
  console.log(`  - Timeout: ${CONFIG.timeout}ms`);
  console.log(`\nEndpoints to Test: ${ENDPOINTS.length}\n`);

  const allResults = [];

  for (const endpoint of ENDPOINTS) {
    const result = await runLoadTest(endpoint);
    allResults.push(result);
  }

  // Overall summary
  console.log('\n════════════════════════════════════════════════════════════\n');
  console.log('📊 Overall Performance Summary:\n');

  const totalRequests = allResults.reduce((sum, r) => sum + r.total, 0);
  const totalSuccessful = allResults.reduce((sum, r) => sum + r.successful, 0);
  const overallSuccessRate = `${((totalSuccessful / totalRequests) * 100).toFixed(1)}%`;

  console.log(`   Total Requests: ${totalRequests}`);
  console.log(`   ✅ Successful: ${totalSuccessful}`);
  console.log(`   Success Rate: ${overallSuccessRate}`);

  // Find slowest endpoints
  const avgTimes = allResults
    .map(r => ({
      name: r.endpoint,
      avg: parseFloat(r.avgResponseTime.replace('ms', '')),
    }))
    .filter(r => !isNaN(r.avg))
    .sort((a, b) => b.avg - a.avg);

  if (avgTimes.length > 0) {
    console.log(`\n   Slowest Endpoints:`);
    avgTimes.slice(0, 3).forEach((r, i) => {
      console.log(`     ${i + 1}. ${r.name}: ${r.avg.toFixed(2)}ms`);
    });
  }

  // Performance recommendations
  console.log(`\n   Performance Recommendations:`);
  const slowEndpoints = avgTimes.filter(r => r.avg > 500);
  if (slowEndpoints.length > 0) {
    console.log(`     ⚠️  ${slowEndpoints.length} endpoint(s) exceed 500ms average:`);
    slowEndpoints.forEach(e => {
      console.log(`        - ${e.name}: ${e.avg.toFixed(2)}ms`);
    });
    console.log(`     💡 Consider: Query optimization, caching, or indexing`);
  } else {
    console.log(`     ✅ All endpoints perform well (< 500ms average)`);
  }

  console.log('\n');

  // Save results
  const fs = require('fs');
  const path = require('path');
  const resultsDir = path.join(process.cwd(), 'tests', 'performance', 'results');
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }

  const resultsFile = path.join(resultsDir, `performance-${Date.now()}.json`);
  fs.writeFileSync(
    resultsFile,
    JSON.stringify({
      timestamp: new Date().toISOString(),
      baseUrl: BASE_URL,
      config: CONFIG,
      results: allResults,
      summary: {
        totalRequests,
        totalSuccessful,
        overallSuccessRate,
      },
    }, null, 2)
  );

  console.log(`✅ Results saved to: ${resultsFile}\n`);
}

// Run tests
runPerformanceTests().catch(console.error);

