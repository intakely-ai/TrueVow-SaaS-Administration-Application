#!/usr/bin/env node

/**
 * Verify Migration 008: Standardize Tenant App Fields
 * 
 * Checks if Migration 008 was successfully executed by verifying:
 * - No tables have is_deleted column
 * - No tables have modified_by column
 * - All tables have deleted_at column
 * - All tables have updated_by column
 */

require('dotenv').config({ path: '.env.local' });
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

async function verifyMigration008() {
  console.log(`\n${colors.cyan}🔍 Verifying Migration 008: Standardize Tenant App Fields...${colors.reset}\n`);

  // Get tenant database connection
  let dbUrl = process.env.TENANT_DATABASE_URL;
  
  if (!dbUrl && process.env.MARKETING_DATABASE_URL) {
    const urls = Array.isArray(process.env.MARKETING_DATABASE_URL) 
      ? process.env.MARKETING_DATABASE_URL 
      : [process.env.MARKETING_DATABASE_URL];
    
    for (const url of urls) {
      if (url && url.includes('flhnyyreaxkmwmexchla')) {
        dbUrl = url;
        break;
      }
    }
  }
  
  if (!dbUrl) {
    const tenantProjectId = 'flhnyyreaxkmwmexchla';
    const dbPassword = process.env.Database_Password;
    if (dbPassword) {
      dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${tenantProjectId}.supabase.co:5432/postgres`;
    } else {
      throw new Error('No tenant database connection found. Please set TENANT_DATABASE_URL or Database_Password in .env.local');
    }
  }

  const config = parseSupabaseUrl(dbUrl);
  const client = new Client({ ...config, ssl: { rejectUnauthorized: false } });
  
  try {
    await client.connect();
    console.log(`${colors.green}✓${colors.reset} Connected to Tenant App database\n`);

    // Get all tables
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        AND table_name NOT LIKE 'pg_%'
        AND table_name NOT LIKE '_prisma%'
      ORDER BY table_name
    `);

    const tables = tablesResult.rows.map(r => r.table_name);
    console.log(`${colors.cyan}Checking ${tables.length} tables...${colors.reset}\n`);

    const results = {
      has_is_deleted: [],
      has_modified_by: [],
      missing_deleted_at: [],
      missing_updated_by: []
    };

    // Check each table
    for (const tableName of tables) {
      const columnsResult = await client.query(`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = $1
      `, [tableName]);

      const columns = columnsResult.rows.map(r => r.column_name);

      if (columns.includes('is_deleted')) {
        results.has_is_deleted.push(tableName);
      }

      if (columns.includes('modified_by')) {
        results.has_modified_by.push(tableName);
      }

      if (!columns.includes('deleted_at')) {
        results.missing_deleted_at.push(tableName);
      }

      if (!columns.includes('updated_by')) {
        results.missing_updated_by.push(tableName);
      }
    }

    // Report results
    console.log(`${colors.yellow}Verification Results:${colors.reset}\n`);

    const allPassed = 
      results.has_is_deleted.length === 0 &&
      results.has_modified_by.length === 0 &&
      results.missing_deleted_at.length === 0 &&
      results.missing_updated_by.length === 0;

    // is_deleted
    if (results.has_is_deleted.length === 0) {
      console.log(`${colors.green}✓${colors.reset} is_deleted: No tables have this column (correct)`);
    } else {
      console.log(`${colors.red}✗${colors.reset} is_deleted: ${results.has_is_deleted.length} tables still have this column`);
      results.has_is_deleted.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // modified_by
    if (results.has_modified_by.length === 0) {
      console.log(`${colors.green}✓${colors.reset} modified_by: No tables have this column (correct)`);
    } else {
      console.log(`${colors.red}✗${colors.reset} modified_by: ${results.has_modified_by.length} tables still have this column`);
      results.has_modified_by.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // deleted_at
    if (results.missing_deleted_at.length === 0) {
      console.log(`${colors.green}✓${colors.reset} deleted_at: All tables have this column`);
    } else {
      console.log(`${colors.red}✗${colors.reset} deleted_at: ${results.missing_deleted_at.length} tables missing`);
      results.missing_deleted_at.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // updated_by
    if (results.missing_updated_by.length === 0) {
      console.log(`${colors.green}✓${colors.reset} updated_by: All tables have this column`);
    } else {
      console.log(`${colors.red}✗${colors.reset} updated_by: ${results.missing_updated_by.length} tables missing`);
      results.missing_updated_by.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // Final verdict
    if (allPassed) {
      console.log(`${colors.green}✅ Migration 008 verification PASSED!${colors.reset}\n`);
      console.log(`${colors.yellow}⚠️  Remember to update application code:${colors.reset}`);
      console.log(`   - Replace is_deleted = FALSE → deleted_at IS NULL`);
      console.log(`   - Replace is_deleted = TRUE → deleted_at IS NOT NULL`);
      console.log(`   - Replace modified_by → updated_by\n`);
      await client.end();
      process.exit(0);
    } else {
      console.log(`${colors.red}❌ Migration 008 verification FAILED${colors.reset}`);
      console.log(`${colors.yellow}Please run Migration 008 to fix field standardization.${colors.reset}\n`);
      await client.end();
      process.exit(1);
    }

  } catch (error) {
    console.error(`\n${colors.red}✗${colors.reset} Error: ${error.message}\n`);
    await client.end();
    process.exit(1);
  }
}

verifyMigration008();


