#!/usr/bin/env node

/**
 * Verify Migration 007: Add Missing Columns
 * 
 * Checks if Migration 007 was successfully executed by verifying:
 * - All tables have deleted_at column
 * - All tables have updated_at column
 * - All tables have created_by column
 * - All tables have updated_by column
 * - Update triggers are created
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

async function verifyMigration007() {
  console.log(`\n${colors.cyan}🔍 Verifying Migration 007: Add Missing Columns...${colors.reset}\n`);

  // Get database connection
  let dbUrl = process.env.ADMIN_DATABASE_URL;
  
  if (!dbUrl && process.env.MARKETING_DATABASE_URL) {
    const urls = Array.isArray(process.env.MARKETING_DATABASE_URL) 
      ? process.env.MARKETING_DATABASE_URL 
      : [process.env.MARKETING_DATABASE_URL];
    
    for (const url of urls) {
      if (url && url.includes('jahhqcypxjkxwrfzpyxd')) {
        dbUrl = url;
        break;
      }
    }
  }
  
  if (!dbUrl) {
    const adminProjectId = 'jahhqcypxjkxwrfzpyxd';
    const dbPassword = process.env.Database_Password;
    if (dbPassword) {
      dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${adminProjectId}.supabase.co:5432/postgres`;
    } else {
      throw new Error('No database connection found. Please set ADMIN_DATABASE_URL or Database_Password in .env.local');
    }
  }

  const config = parseSupabaseUrl(dbUrl);
  const client = new Client({ ...config, ssl: { rejectUnauthorized: false } });
  
  try {
    await client.connect();
    console.log(`${colors.green}✓${colors.reset} Connected to SaaS Admin database\n`);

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
      deleted_at: { missing: [], present: [] },
      updated_at: { missing: [], present: [] },
      created_by: { missing: [], present: [] },
      updated_by: { missing: [], present: [] },
      triggers: { missing: [], present: [] }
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

      // Check columns
      if (columns.includes('deleted_at')) {
        results.deleted_at.present.push(tableName);
      } else {
        results.deleted_at.missing.push(tableName);
      }

      if (columns.includes('updated_at')) {
        results.updated_at.present.push(tableName);
      } else {
        results.updated_at.missing.push(tableName);
      }

      if (columns.includes('created_by')) {
        results.created_by.present.push(tableName);
      } else {
        results.created_by.missing.push(tableName);
      }

      if (columns.includes('updated_by')) {
        results.updated_by.present.push(tableName);
      } else {
        results.updated_by.missing.push(tableName);
      }

      // Check trigger
      const triggerResult = await client.query(`
        SELECT EXISTS (
          SELECT 1 
          FROM pg_trigger 
          WHERE tgname = $1
        )
      `, [`trg_${tableName}_updated`]);

      if (triggerResult.rows[0].exists) {
        results.triggers.present.push(tableName);
      } else if (columns.includes('updated_at')) {
        results.triggers.missing.push(tableName);
      }
    }

    // Report results
    console.log(`${colors.yellow}Verification Results:${colors.reset}\n`);

    const allPassed = 
      results.deleted_at.missing.length === 0 &&
      results.updated_at.missing.length === 0 &&
      results.created_by.missing.length === 0 &&
      results.updated_by.missing.length === 0 &&
      results.triggers.missing.length === 0;

    // deleted_at
    if (results.deleted_at.missing.length === 0) {
      console.log(`${colors.green}✓${colors.reset} deleted_at: All ${results.deleted_at.present.length} tables have this column`);
    } else {
      console.log(`${colors.red}✗${colors.reset} deleted_at: ${results.deleted_at.missing.length} tables missing`);
      results.deleted_at.missing.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // updated_at
    if (results.updated_at.missing.length === 0) {
      console.log(`${colors.green}✓${colors.reset} updated_at: All ${results.updated_at.present.length} tables have this column`);
    } else {
      console.log(`${colors.red}✗${colors.reset} updated_at: ${results.updated_at.missing.length} tables missing`);
      results.updated_at.missing.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // created_by
    if (results.created_by.missing.length === 0) {
      console.log(`${colors.green}✓${colors.reset} created_by: All ${results.created_by.present.length} tables have this column`);
    } else {
      console.log(`${colors.red}✗${colors.reset} created_by: ${results.created_by.missing.length} tables missing`);
      results.created_by.missing.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // updated_by
    if (results.updated_by.missing.length === 0) {
      console.log(`${colors.green}✓${colors.reset} updated_by: All ${results.updated_by.present.length} tables have this column`);
    } else {
      console.log(`${colors.red}✗${colors.reset} updated_by: ${results.updated_by.missing.length} tables missing`);
      results.updated_by.missing.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // triggers
    if (results.triggers.missing.length === 0) {
      console.log(`${colors.green}✓${colors.reset} update triggers: All ${results.triggers.present.length} tables have triggers`);
    } else {
      console.log(`${colors.yellow}⚠${colors.reset} update triggers: ${results.triggers.missing.length} tables missing triggers`);
      results.triggers.missing.forEach(t => console.log(`    - ${t}`));
    }
    console.log('');

    // Final verdict
    if (allPassed) {
      console.log(`${colors.green}✅ Migration 007 verification PASSED!${colors.reset}\n`);
      await client.end();
      process.exit(0);
    } else {
      console.log(`${colors.red}❌ Migration 007 verification FAILED${colors.reset}`);
      console.log(`${colors.yellow}Please run Migration 007 to fix missing columns.${colors.reset}\n`);
      await client.end();
      process.exit(1);
    }

  } catch (error) {
    console.error(`\n${colors.red}✗${colors.reset} Error: ${error.message}\n`);
    await client.end();
    process.exit(1);
  }
}

verifyMigration007();


