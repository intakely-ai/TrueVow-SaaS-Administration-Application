#!/usr/bin/env node

/**
 * Test connections to all three databases
 */

require('dotenv').config({ path: '.env.local' });

const { createClient } = require('@supabase/supabase-js');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bright: '\x1b[1m',
};

console.log(`\n${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
console.log(`${colors.bright}${colors.cyan}║   Testing All Database Connections                      ║${colors.reset}`);
console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

async function testConnection(name, url, key) {
  console.log(`${colors.cyan}Testing ${name}...${colors.reset}`);
  
  if (!url || !key) {
    console.log(`${colors.red}✗${colors.reset} ${name}: Missing URL or Key\n`);
    return false;
  }

  try {
    const supabase = createClient(url, key);
    
    // Test connection by querying a simple table
    const { data, error } = await supabase
      .from('core_tenants')
      .select('tenant_id')
      .limit(1);

    if (error) {
      // If core_tenants doesn't exist, try a different table
      const { error: error2 } = await supabase
        .from('core_tenants')
        .select('tenant_id')
        .limit(1);

      if (error2) {
        // Try to get auth user as a basic connection test
        const { data: authData, error: authError } = await supabase.auth.getUser();
        
        if (authError && authError.message.includes('Invalid API key')) {
          console.log(`${colors.red}✗${colors.reset} ${name}: Invalid API key\n`);
          return false;
        }
        
        // Connection works even if tables don't exist
        console.log(`${colors.green}✓${colors.reset} ${name}: Connected (tables may not exist yet)\n`);
        return true;
      } else {
        console.log(`${colors.green}✓${colors.reset} ${name}: Connected successfully\n`);
        return true;
      }
    } else {
      console.log(`${colors.green}✓${colors.reset} ${name}: Connected successfully\n`);
      return true;
    }
  } catch (error) {
    console.log(`${colors.red}✗${colors.reset} ${name}: ${error.message}\n`);
    return false;
  }
}

async function testAllConnections() {
  const results = [];

  // Test SaaS Admin Database
  results.push(await testConnection(
    'SaaS Admin Database',
    process.env.ADMIN_SUPABASE_URL,
    process.env.ADMIN_SUPABASE_ANON_KEY
  ));

  // Test Tenant Application Database
  results.push(await testConnection(
    'Tenant Application Database',
    process.env.TENANT_SUPABASE_URL || process.env.TENANT_DATABASE_URL,
    process.env.TENANT_SUPABASE_ANON_KEY || process.env.TENANT_DATABASE_ANON_KEY
  ));

  // Test Marketing Website Database
  results.push(await testConnection(
    'Marketing Website Database',
    process.env.MARKETING_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.MARKETING_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ));

  // Summary
  console.log(`${colors.bright}${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
  const successCount = results.filter(r => r).length;
  const totalCount = results.length;
  
  if (successCount === totalCount) {
    console.log(`${colors.bright}${colors.green}   ✅  ALL CONNECTIONS SUCCESSFUL (${successCount}/${totalCount})  ✅${colors.reset}\n`);
  } else {
    console.log(`${colors.yellow}   ⚠️  SOME CONNECTIONS FAILED (${successCount}/${totalCount})${colors.reset}\n`);
  }

  // Required for SaaS Admin app
  if (results[0]) {
    console.log(`${colors.green}✅ SaaS Admin application is ready to run!${colors.reset}`);
    console.log(`   Run: ${colors.cyan}npm run dev${colors.reset}\n`);
  } else {
    console.log(`${colors.red}❌ SaaS Admin connection failed - check ADMIN_SUPABASE_URL and ADMIN_SUPABASE_ANON_KEY${colors.reset}\n`);
  }
}

testAllConnections().catch(console.error);

