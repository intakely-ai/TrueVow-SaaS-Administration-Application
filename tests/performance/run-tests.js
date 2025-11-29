/**
 * Performance Test Runner
 * 
 * Runs performance tests using k6 or Artillery
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || '';

console.log('🚀 Starting Performance Tests...
');
console.log(`Base URL: ${BASE_URL}
`);

// Check if k6 is installed
try {
  execSync('k6 version', { stdio: 'ignore' });
  console.log('✅ k6 found, running k6 tests...
');
  
  execSync(`k6 run --env BASE_URL=${BASE_URL} --env API_KEY=${API_KEY} tests/performance/load-test.js`, {
    stdio: 'inherit',
  });
} catch (error) {
  console.log('⚠️  k6 not found, trying Artillery...
');
  
  try {
    execSync('artillery --version', { stdio: 'ignore' });
    console.log('✅ Artillery found, running Artillery tests...
');
    
    execSync(`artillery run --target ${BASE_URL} tests/performance/artillery-config.yml`, {
      stdio: 'inherit',
      env: { ...process.env, API_KEY },
    });
  } catch (error2) {
    console.log('❌ Neither k6 nor Artillery found. Please install one:');
    console.log('   npm install -g k6');
    console.log('   OR');
    console.log('   npm install -g artillery
');
    process.exit(1);
  }
}
