/**
 * Run Functional Tests with Real Data
 * 
 * This script runs actual API tests with demo data injection
 */

const { execSync } = require('child_process');
const path = require('path');

console.log('🧪 Running Functional Tests with Real Data...\n');
console.log('════════════════════════════════════════════════════════════\n');

// Set test environment
process.env.NODE_ENV = 'test';
process.env.TEST_API_URL = process.env.TEST_API_URL || 'http://localhost:3000';

try {
  // Run Jest with functional tests
  const testFiles = [
    'tests/api/v1/leads-functional.test.ts',
    'tests/api/v1/tenants-functional.test.ts',
    'tests/api/v1/tasks-functional.test.ts',
    'tests/api/v1/support-tickets-functional.test.ts',
    'tests/api/v1/billing-invoices-functional.test.ts',
    'tests/api/v1/analytics-functional.test.ts',
    'tests/api/v1/time-tracking-functional.test.ts',
    'tests/api/v1/security-functional.test.ts',
    'tests/api/v1/marketing-functional.test.ts',
  ].map(f => path.join(process.cwd(), f));

  console.log('📋 Test Files:');
  testFiles.forEach(file => {
    console.log(`   - ${path.relative(process.cwd(), file)}`);
  });
  console.log('');

  // Run tests
  const result = execSync(
    `npx jest ${testFiles.join(' ')} --verbose --no-coverage`,
    {
      encoding: 'utf8',
      stdio: 'inherit',
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: 'test',
      },
    }
  );

  console.log('\n✅ Functional tests completed!\n');
} catch (error) {
  console.error('\n❌ Functional tests failed!\n');
  console.error('Make sure:');
  console.error('  1. Development server is running (npm run dev)');
  console.error('  2. Database is accessible');
  console.error('  3. Test environment variables are set\n');
  process.exit(1);
}

