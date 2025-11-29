#!/usr/bin/env node

/**
 * Fix Redundant Tenants Table
 * 
 * Executes the migration to remove redundant 'core_tenants' table
 * and update all foreign key references to 'core_tenants'
 */

require('dotenv').config({ path: '.env.local' });
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const readline = require('readline');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

function parseSupabaseUrl(url) {
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) throw new Error('Invalid URL');
  let password = match[2];
  try { password = decodeURIComponent(password); } catch (e) {}
  return {
    user: match[1], password, host: match[3],
    port: parseInt(match[4]), database: match[5]
  };
}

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

async function fixRedundantTenants() {
  console.log(`\n${colors.cyan}🔧 Fixing Redundant Tenants Table...${colors.reset}\n`);

  // Get database connection
  let dbUrl = process.env.ADMIN_DATABASE_URL;
  
  if (!dbUrl && process.env.MARKETING_DATABASE_URL) {
    const marketingUrl = process.env.MARKETING_DATABASE_URL;
    if (marketingUrl.includes('jahhqcypxjkxwrfzpyxd')) {
      dbUrl = marketingUrl;
    }
  }
  
  if (!dbUrl) {
    const adminProjectId = 'jahhqcypxjkxwrfzpyxd';
    const dbPassword = process.env.Database_Password || 'Intakely%40786';
    dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${adminProjectId}.supabase.co:5432/postgres`;
  }

  const config = parseSupabaseUrl(dbUrl);
  const client = new Client({ ...config, ssl: { rejectUnauthorized: false } });
  
  try {
    await client.connect();
    console.log(`${colors.green}✓${colors.reset} Connected to database\n`);

    // Read migration file
    const migrationPath = path.join(__dirname, '../supabase/migrations/005_fix_redundant_tenants_table.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Show what will be done
    console.log(`${colors.yellow}⚠${colors.reset} This migration will:`);
    console.log(`  1. Update 8 foreign key constraints to reference 'core_tenants'`);
    console.log(`  2. Migrate any unique data from 'core_tenants' to 'core_tenants'`);
    console.log(`  3. Drop the redundant 'core_tenants' table\n`);

    // Confirm
    const confirm = await prompt(`${colors.cyan}Proceed with migration? (yes/no): ${colors.reset}`);
    if (confirm.toLowerCase() !== 'yes') {
      console.log(`${colors.yellow}Migration cancelled${colors.reset}\n`);
      await client.end();
      return;
    }

    // Execute migration
    console.log(`\n${colors.cyan}Executing migration...${colors.reset}\n`);
    await client.query(migrationSQL);

    console.log(`\n${colors.green}✓${colors.reset} Migration completed successfully!\n`);

    // Verify
    console.log(`${colors.cyan}Verifying migration...${colors.reset}\n`);
    
    const tenantsExists = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'core_tenants'
      ) as exists
    `);

    if (tenantsExists.rows[0].exists) {
      console.log(`${colors.yellow}⚠${colors.reset} tenants table still exists - manual review may be needed\n`);
    } else {
      console.log(`${colors.green}✓${colors.reset} tenants table removed successfully\n`);
    }

    // Check foreign keys
    const fkCheck = await client.query(`
      SELECT COUNT(*) as count
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND ccu.table_name = 'core_tenants'
    `);

    const remainingRefs = parseInt(fkCheck.rows[0].count);
    if (remainingRefs > 0) {
      console.log(`${colors.yellow}⚠${colors.reset} Still have ${remainingRefs} foreign key references to tenants\n`);
    } else {
      console.log(`${colors.green}✓${colors.reset} All foreign key references updated\n`);
    }

    await client.end();
    console.log(`${colors.green}✅ Fix complete!${colors.reset}\n`);

  } catch (error) {
    console.error(`\n${colors.red}✗${colors.reset} Migration failed: ${error.message}\n`);
    await client.end();
    process.exit(1);
  }
}

fixRedundantTenants();

