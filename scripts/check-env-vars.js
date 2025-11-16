#!/usr/bin/env node

/**
 * Check what environment variables are loaded from .env.local
 */

require('dotenv').config({ path: '.env.local' });

console.log('\n📋 Environment Variables Loaded from .env.local:\n');

const allVars = Object.keys(process.env)
  .filter(key => 
    key.includes('SUPABASE') || 
    key.includes('ADMIN') || 
    key.includes('DATABASE') ||
    key.includes('NEXT_PUBLIC')
  )
  .sort();

if (allVars.length === 0) {
  console.log('❌ No Supabase/Admin variables found\n');
  console.log('Make sure your .env.local file contains:');
  console.log('  ADMIN_SUPABASE_URL=...');
  console.log('  ADMIN_SUPABASE_ANON_KEY=...');
  console.log('  ADMIN_SUPABASE_SERVICE_KEY=...\n');
} else {
  allVars.forEach(key => {
    const value = process.env[key];
    if (value) {
      // Show first 30 chars and last 10 chars for security
      const display = value.length > 40 
        ? value.substring(0, 30) + '...' + value.substring(value.length - 10)
        : value.substring(0, 20) + '...';
      console.log(`  ${key}: ${display}`);
    }
  });
  console.log('');
  
  // Check for required ones
  const required = {
    'ADMIN_SUPABASE_URL': process.env.ADMIN_SUPABASE_URL,
    'ADMIN_SUPABASE_ANON_KEY': process.env.ADMIN_SUPABASE_ANON_KEY,
    'ADMIN_SUPABASE_SERVICE_KEY': process.env.ADMIN_SUPABASE_SERVICE_KEY,
  };
  
  console.log('Required Variables Status:');
  Object.entries(required).forEach(([key, value]) => {
    if (value && value.length > 10) {
      console.log(`  ✅ ${key}: Present`);
    } else {
      console.log(`  ❌ ${key}: Missing`);
    }
  });
  console.log('');
}

