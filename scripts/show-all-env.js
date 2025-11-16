#!/usr/bin/env node

/**
 * Show ALL environment variables (for debugging)
 */

require('dotenv').config({ path: '.env.local' });

console.log('\n📋 ALL Environment Variables from .env.local:\n');

// Get all env vars that might be related
const allVars = Object.keys(process.env)
  .filter(key => 
    key.includes('SUPABASE') || 
    key.includes('ADMIN') || 
    key.includes('TENANT') ||
    key.includes('MARKETING') ||
    key.includes('DATABASE')
  )
  .sort();

if (allVars.length === 0) {
  console.log('No relevant variables found\n');
} else {
  allVars.forEach(key => {
    const value = process.env[key];
    if (value) {
      // Show first 40 chars for identification
      const display = value.length > 50 
        ? value.substring(0, 40) + '...'
        : value.substring(0, 30) + '...';
      console.log(`  ${key.padEnd(40)} = ${display}`);
    } else {
      console.log(`  ${key.padEnd(40)} = (empty)`);
    }
  });
}

console.log('\n🔍 Looking for SaaS Admin variables:\n');

const adminVars = {
  'ADMIN_SUPABASE_URL': process.env.ADMIN_SUPABASE_URL,
  'ADMIN_SUPABASE_ANON_KEY': process.env.ADMIN_SUPABASE_ANON_KEY,
  'ADMIN_SUPABASE_SERVICE_KEY': process.env.ADMIN_SUPABASE_SERVICE_KEY,
  'ADMIN_DATABASE_URL': process.env.ADMIN_DATABASE_URL,
};

Object.entries(adminVars).forEach(([key, value]) => {
  if (value && value.length > 10) {
    console.log(`  ✅ ${key}: Found (${value.length} chars)`);
  } else {
    console.log(`  ❌ ${key}: Not found`);
  }
});

console.log('\n💡 If variables are missing, check:');
console.log('  1. Variable names are exactly: ADMIN_SUPABASE_URL, ADMIN_SUPABASE_ANON_KEY, ADMIN_SUPABASE_SERVICE_KEY');
console.log('  2. No spaces around the = sign');
console.log('  3. No quotes around values (unless needed for special characters)');
console.log('  4. File is saved as .env.local (not .env.local.txt)\n');

