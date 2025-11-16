#!/usr/bin/env node

/**
 * TrueVow SaaS Admin Schema - Automated Deployment
 * 
 * This script automatically deploys the SaaS Admin database schema to Supabase
 * 
 * Usage:
 *   node scripts/deploy-saas-admin-schema.js
 * 
 * Requirements:
 *   - Supabase Admin Database URL
 *   - Supabase Service Role Key (for admin operations)
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  gray: '\x1b[90m'
};

const { Client } = require('pg');

// Progress bar helper
function showProgress(message, step, total) {
  const percent = Math.round((step / total) * 100);
  const barLength = 30;
  const filled = Math.round((barLength * step) / total);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);
  
  process.stdout.write(`\r${colors.cyan}${bar}${colors.reset} ${percent}% ${colors.gray}${message}${colors.reset}`);
  
  if (step === total) {
    console.log(''); // New line when complete
  }
}

// Get user input
function prompt(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// Extract connection string components
function parseSupabaseUrl(url) {
  // Expected format: postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) {
    throw new Error('Invalid Supabase URL format');
  }
  
  return {
    user: match[1],
    password: match[2],
    host: match[3],
    port: parseInt(match[4]),
    database: match[5]
  };
}

// Main deployment function
async function deploySchema() {
  console.log(`\n${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.green}║   🚀  SAAS ADMIN SCHEMA AUTOMATED DEPLOYMENT  🚀          ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

  try {
    // Step 1: Get Supabase credentials
    showProgress('Checking credentials...', 1, 6);
    
    let dbUrl, serviceKey;
    
    // Check environment variables first
    if (process.env.ADMIN_SUPABASE_URL && process.env.ADMIN_SUPABASE_SERVICE_KEY) {
      dbUrl = process.env.ADMIN_SUPABASE_URL;
      serviceKey = process.env.ADMIN_SUPABASE_SERVICE_KEY;
      console.log(`${colors.green}✓${colors.reset} Using credentials from environment variables`);
    } else {
      console.log(`\n${colors.yellow}⚠${colors.reset} No credentials found in environment.\n`);
      console.log(`${colors.gray}You can find these in your Supabase Dashboard → Settings → Database${colors.reset}\n`);
      
      dbUrl = await prompt(`${colors.cyan}Enter Admin Database URL:${colors.reset} `);
      serviceKey = await prompt(`${colors.cyan}Enter Service Role Key:${colors.reset} `);
      
      if (!dbUrl || !serviceKey) {
        throw new Error('Database credentials are required');
      }
    }

    // Step 2: Load schema file
    showProgress('Loading schema file...', 2, 6);
    // Try improved schema first, fallback to original
    let schemaPath = path.join(__dirname, '../supabase/migrations/004_saas_admin_schema_improved.sql');
    if (!fs.existsSync(schemaPath)) {
      schemaPath = path.join(__dirname, '../supabase/migrations/003_saas_admin_schema.sql');
    }
    
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found: ${schemaPath}`);
    }
    
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    console.log(`${colors.green}✓${colors.reset} Loaded schema (${schemaSQL.length.toLocaleString()} characters)`);

    // Step 3: Connect to database
    showProgress('Connecting to Supabase...', 3, 6);
    
    const connectionConfig = parseSupabaseUrl(dbUrl);
    const client = new Client({
      ...connectionConfig,
      ssl: { rejectUnauthorized: false }
    });

    await client.connect();
    console.log(`${colors.green}✓${colors.reset} Connected to ${connectionConfig.host}`);

    // Step 4: Check if schema already exists
    showProgress('Checking existing schema...', 4, 6);
    
    const checkResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name IN (
          'tenant_accounts', 'subscription_plans', 'billing_invoices', 
          'system_admin_users', 'usage_metrics'
        )
    `);
    
    const existingTableCount = parseInt(checkResult.rows[0].count);
    
    if (existingTableCount > 0) {
      console.log(`${colors.yellow}⚠${colors.reset} Found ${existingTableCount} existing SaaS Admin tables`);
      const overwrite = await prompt(`${colors.yellow}Overwrite existing schema? (yes/no):${colors.reset} `);
      
      if (overwrite.toLowerCase() !== 'yes') {
        console.log(`${colors.red}✗${colors.reset} Deployment cancelled by user`);
        await client.end();
        return;
      }
      
      // Drop existing tables
      console.log(`${colors.yellow}Dropping existing tables...${colors.reset}`);
      await client.query(`
        DROP TABLE IF EXISTS system_health_checks CASCADE;
        DROP TABLE IF EXISTS system_feature_flags CASCADE;
        DROP TABLE IF EXISTS system_audit_log CASCADE;
        DROP TABLE IF EXISTS system_admin_users CASCADE;
        DROP TABLE IF EXISTS usage_metrics CASCADE;
        DROP TABLE IF EXISTS billing_payments CASCADE;
        DROP TABLE IF EXISTS billing_invoices CASCADE;
        DROP TABLE IF EXISTS subscription_tenants CASCADE;
        DROP TABLE IF EXISTS subscription_plans CASCADE;
        DROP TABLE IF EXISTS tenant_settings CASCADE;
        DROP TABLE IF EXISTS tenant_users CASCADE;
        DROP TABLE IF EXISTS tenant_accounts CASCADE;
        DROP VIEW IF EXISTS view_revenue_metrics CASCADE;
        DROP VIEW IF EXISTS view_tenant_overview CASCADE;
      `);
      console.log(`${colors.green}✓${colors.reset} Existing tables dropped`);
    } else {
      console.log(`${colors.green}✓${colors.reset} No existing schema detected (clean install)`);
    }

    // Step 5: Deploy schema
    showProgress('Deploying schema...', 5, 6);
    console.log(`\n${colors.bright}${colors.yellow}⏳ Executing SQL (this may take 20-30 seconds)...${colors.reset}`);
    
    const startTime = Date.now();
    await client.query(schemaSQL);
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    console.log(`${colors.green}✓${colors.reset} Schema deployed successfully in ${duration}s`);

    // Step 6: Verify deployment
    showProgress('Verifying tables...', 6, 6);
    
    const verifyResult = await client.query(`
      SELECT 
        table_name,
        (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    const viewResult = await client.query(`
      SELECT table_name
      FROM information_schema.views
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);

    console.log(`${colors.green}✓${colors.reset} Verification complete\n`);

    // Success Report
    console.log(`${colors.bright}${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.green}   ✅  DEPLOYMENT SUCCESSFUL  ✅${colors.reset}\n`);
    
    console.log(`${colors.yellow}📊 TABLES CREATED (${verifyResult.rows.length}):${colors.reset}\n`);
    
    // Group tables by category
    const categories = {
      'TENANT MANAGEMENT': ['tenant_accounts', 'tenant_users', 'tenant_settings'],
      'SUBSCRIPTION': ['subscription_plans', 'subscription_tenants'],
      'BILLING': ['billing_invoices', 'billing_payments'],
      'USAGE': ['usage_metrics'],
      'SYSTEM': ['system_admin_users', 'system_audit_log', 'system_feature_flags', 'system_health_checks']
    };

    for (const [category, tableNames] of Object.entries(categories)) {
      console.log(`  ${colors.white}${category}:${colors.reset}`);
      tableNames.forEach(tableName => {
        const tableInfo = verifyResult.rows.find(r => r.table_name === tableName);
        if (tableInfo) {
          console.log(`    ${colors.green}✓${colors.reset} ${colors.gray}${tableName}${colors.reset} (${tableInfo.column_count} columns)`);
        }
      });
      console.log('');
    }

    console.log(`${colors.yellow}📊 VIEWS CREATED (${viewResult.rows.length}):${colors.reset}`);
    viewResult.rows.forEach(view => {
      console.log(`  ${colors.green}✓${colors.reset} ${colors.gray}${view.table_name}${colors.reset}`);
    });
    console.log('');

    // Check pre-populated data
    const planCount = await client.query('SELECT COUNT(*) FROM subscription_plans');
    console.log(`${colors.yellow}📦 PRE-POPULATED DATA:${colors.reset}`);
    console.log(`  ${colors.green}✓${colors.reset} ${planCount.rows[0].count} subscription plans (Free Trial, Basic, Pro, Enterprise)`);
    console.log('');

    console.log(`${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`\n${colors.bright}${colors.green}🎉 All done! Your SaaS Admin database is ready.${colors.reset}\n`);
    console.log(`${colors.yellow}Next Steps:${colors.reset}`);
    console.log(`  1. Open Supabase Dashboard → Table Editor`);
    console.log(`  2. Verify tables appear correctly`);
    console.log(`  3. Start building your admin dashboard!\n`);

    await client.end();

  } catch (error) {
    console.error(`\n${colors.red}✗ Deployment failed:${colors.reset}`, error.message);
    console.error(`\n${colors.gray}Error details:${colors.reset}`, error);
    process.exit(1);
  }
}

// Run deployment
deploySchema();

