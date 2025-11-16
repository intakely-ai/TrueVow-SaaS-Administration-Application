#!/usr/bin/env node

/**
 * Verify .env.local configuration
 * Checks if required environment variables are set
 */

require('dotenv').config({ path: '.env.local' });

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

console.log(`\n${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
console.log(`${colors.cyan}║   Environment Variables Verification                      ║${colors.reset}`);
console.log(`${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

const required = [
  'ADMIN_SUPABASE_URL',
  'ADMIN_SUPABASE_ANON_KEY',
  'ADMIN_SUPABASE_SERVICE_KEY',
];

let allPresent = true;
const results = [];

required.forEach(key => {
  const value = process.env[key];
  if (value && value.length > 10 && !value.includes('your-') && !value.includes('example')) {
    // Mask the key for security
    const masked = value.substring(0, 20) + '...' + value.substring(value.length - 10);
    console.log(`${colors.green}✓${colors.reset} ${key}: ${masked}`);
    results.push({ key, status: 'ok', value: masked });
  } else {
    console.log(`${colors.red}✗${colors.reset} ${key}: Missing or not configured`);
    results.push({ key, status: 'missing' });
    allPresent = false;
  }
});

console.log('');

if (allPresent) {
  console.log(`${colors.green}✅ All required environment variables are configured!${colors.reset}\n`);
  console.log(`${colors.cyan}Next steps:${colors.reset}`);
  console.log(`  1. Run: ${colors.yellow}npm run dev${colors.reset}`);
  console.log(`  2. Open: ${colors.yellow}http://localhost:3000${colors.reset}`);
  console.log(`  3. Login with your Supabase admin credentials\n`);
  process.exit(0);
} else {
  console.log(`${colors.red}❌ Some required variables are missing${colors.reset}\n`);
  console.log(`${colors.yellow}Please add these to your .env.local file:${colors.reset}`);
  console.log(`  ADMIN_SUPABASE_URL=https://your-project-id.supabase.co`);
  console.log(`  ADMIN_SUPABASE_ANON_KEY=your-anon-key`);
  console.log(`  ADMIN_SUPABASE_SERVICE_KEY=your-service-role-key\n`);
  process.exit(1);
}

