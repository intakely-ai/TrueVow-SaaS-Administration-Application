#!/usr/bin/env node

/**
 * Check Foreign Key References to 'core_tenants' Table
 * 
 * Identifies all tables that reference the 'core_tenants' table
 * to determine if it can be safely removed or needs migration
 */

require('dotenv').config({ path: '.env.local' });
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m'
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

async function checkTenantsReferences() {
  console.log(`\n${colors.cyan}🔍 Checking References to 'core_tenants' Table...${colors.reset}\n`);

  // Use SaaS Admin database (jahhqcypxjkxwrfzpyxd)
  let dbUrl = process.env.ADMIN_DATABASE_URL;
  
  // If MARKETING_DATABASE_URL points to SaaS Admin, use it
  if (!dbUrl && process.env.MARKETING_DATABASE_URL) {
    const marketingUrl = process.env.MARKETING_DATABASE_URL;
    if (marketingUrl.includes('jahhqcypxjkxwrfzpyxd')) {
      dbUrl = marketingUrl;
    }
  }
  
  // Construct if needed
  if (!dbUrl) {
    const adminProjectId = 'jahhqcypxjkxwrfzpyxd';
    const dbPassword = process.env.Database_Password || 'Intakely%40786';
    dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${adminProjectId}.supabase.co:5432/postgres`;
  }
  
  if (!dbUrl) {
    throw new Error('SaaS Admin database URL not found');
  }

  const config = parseSupabaseUrl(dbUrl);
  const client = new Client({ ...config, ssl: { rejectUnauthorized: false } });
  await client.connect();

  try {
    // Find all foreign keys referencing 'core_tenants'
    const fkResult = await client.query(`
      SELECT
        tc.table_name AS referencing_table,
        kcu.column_name AS referencing_column,
        ccu.table_name AS referenced_table,
        ccu.column_name AS referenced_column,
        tc.constraint_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND ccu.table_name = 'core_tenants'
      ORDER BY tc.table_name, kcu.column_name
    `);

    console.log(`${colors.yellow}Tables Referencing 'core_tenants':${colors.reset}\n`);
    
    if (fkResult.rows.length === 0) {
      console.log(`${colors.green}✓${colors.reset} No foreign key references found\n`);
    } else {
      fkResult.rows.forEach(row => {
        console.log(`  ${colors.cyan}${row.referencing_table}${colors.reset}.${row.referencing_column} → tenants.${row.referenced_column}`);
      });
      console.log(`\n${colors.yellow}Total References: ${fkResult.rows.length}${colors.reset}\n`);
    }

    // Check if tenants table has data
    const countResult = await client.query(`SELECT COUNT(*) as count FROM core_tenants`);
    const tenantsCount = parseInt(countResult.rows[0].count);

    // Check if core_tenants table has data
    const coreCountResult = await client.query(`SELECT COUNT(*) as count FROM core_tenants`);
    const coreTenantsCount = parseInt(coreCountResult.rows[0].count);

    console.log(`${colors.yellow}Data Comparison:${colors.reset}\n`);
    console.log(`  tenants table: ${tenantsCount} records`);
    console.log(`  core_tenants table: ${coreTenantsCount} records\n`);

    // Check for overlapping tenant_ids
    if (tenantsCount > 0 && coreTenantsCount > 0) {
      const overlapResult = await client.query(`
        SELECT COUNT(*) as overlap_count
        FROM core_tenants t
        INNER JOIN core_tenants ct ON t.tenant_id = ct.tenant_id
      `);
      const overlapCount = parseInt(overlapResult.rows[0].overlap_count);
      console.log(`  Overlapping tenant_ids: ${overlapCount}\n`);
    }

    // Generate recommendation
    console.log(`${colors.cyan}📝 RECOMMENDATION:${colors.reset}\n`);

    if (fkResult.rows.length === 0 && tenantsCount === 0) {
      console.log(`${colors.green}✓${colors.reset} Safe to remove: No references and no data\n`);
      console.log(`  Action: DROP TABLE tenants CASCADE;\n`);
    } else if (fkResult.rows.length > 0) {
      console.log(`${colors.yellow}⚠${colors.reset} Cannot remove: Has ${fkResult.rows.length} foreign key references\n`);
      console.log(`  Action Required:`);
      console.log(`  1. Update foreign keys to reference 'core_tenants' instead`);
      console.log(`  2. Migrate any unique data from 'core_tenants' to 'core_tenants'`);
      console.log(`  3. Drop 'core_tenants' table\n`);
    } else {
      console.log(`${colors.yellow}⚠${colors.reset} Has data but no references\n`);
      console.log(`  Action: Migrate data to 'core_tenants' then drop table\n`);
    }

    await client.end();

  } catch (error) {
    console.error(`${colors.red}✗${colors.reset} Error: ${error.message}\n`);
    await client.end();
    process.exit(1);
  }
}

checkTenantsReferences();

