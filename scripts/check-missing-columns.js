#!/usr/bin/env node

/**
 * Check Missing Columns in Existing Tables
 * 
 * Identifies tables missing:
 * - deleted_at (for soft delete)
 * - updated_at (for timestamp tracking)
 * - created_by / updated_by (for audit trail)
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

async function checkMissingColumns() {
  console.log(`\n${colors.cyan}🔍 Checking Missing Columns...${colors.reset}\n`);

  // Get database connection - try multiple sources
  let dbUrl = process.env.ADMIN_DATABASE_URL;
  
  // Check MARKETING_DATABASE_URL for SaaS Admin project ID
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
  
  // Construct URL if needed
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
    console.log(`${colors.green}✓${colors.reset} Connected to database\n`);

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
    console.log(`${colors.cyan}Found ${tables.length} tables to check${colors.reset}\n`);

    const missingColumns = {
      deleted_at: [],
      updated_at: [],
      created_by: [],
      updated_by: []
    };

    // Check each table for missing columns
    for (const tableName of tables) {
      const columnsResult = await client.query(`
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = $1
      `, [tableName]);

      const columns = columnsResult.rows.map(r => r.column_name);

      if (!columns.includes('deleted_at')) {
        missingColumns.deleted_at.push(tableName);
      }
      if (!columns.includes('updated_at')) {
        missingColumns.updated_at.push(tableName);
      }
      if (!columns.includes('created_by')) {
        missingColumns.created_by.push(tableName);
      }
      if (!columns.includes('updated_by')) {
        missingColumns.updated_by.push(tableName);
      }
    }

    // Report results
    console.log(`${colors.yellow}Missing Columns Report:${colors.reset}\n`);

    if (missingColumns.deleted_at.length > 0) {
      console.log(`${colors.yellow}Tables missing 'deleted_at' (${missingColumns.deleted_at.length}):${colors.reset}`);
      missingColumns.deleted_at.forEach(t => console.log(`  - ${t}`));
      console.log('');
    } else {
      console.log(`${colors.green}✓${colors.reset} All tables have 'deleted_at'\n`);
    }

    if (missingColumns.updated_at.length > 0) {
      console.log(`${colors.yellow}Tables missing 'updated_at' (${missingColumns.updated_at.length}):${colors.reset}`);
      missingColumns.updated_at.forEach(t => console.log(`  - ${t}`));
      console.log('');
    } else {
      console.log(`${colors.green}✓${colors.reset} All tables have 'updated_at'\n`);
    }

    if (missingColumns.created_by.length > 0) {
      console.log(`${colors.yellow}Tables missing 'created_by' (${missingColumns.created_by.length}):${colors.reset}`);
      missingColumns.created_by.forEach(t => console.log(`  - ${t}`));
      console.log('');
    } else {
      console.log(`${colors.green}✓${colors.reset} All tables have 'created_by'\n`);
    }

    if (missingColumns.updated_by.length > 0) {
      console.log(`${colors.yellow}Tables missing 'updated_by' (${missingColumns.updated_by.length}):${colors.reset}`);
      missingColumns.updated_by.forEach(t => console.log(`  - ${t}`));
      console.log('');
    } else {
      console.log(`${colors.green}✓${colors.reset} All tables have 'updated_by'\n`);
    }

    // Generate SQL for missing columns
    if (missingColumns.deleted_at.length > 0 || missingColumns.updated_at.length > 0 || 
        missingColumns.created_by.length > 0 || missingColumns.updated_by.length > 0) {
      console.log(`${colors.cyan}SQL to add missing columns:${colors.reset}\n`);
      console.log('BEGIN;');
      console.log('');

      // Add deleted_at
      missingColumns.deleted_at.forEach(table => {
        console.log(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;`);
      });

      // Add updated_at
      missingColumns.updated_at.forEach(table => {
        console.log(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();`);
        console.log(`CREATE TRIGGER trg_${table}_updated BEFORE UPDATE ON ${table} FOR EACH ROW EXECUTE FUNCTION update_timestamp();`);
      });

      // Add created_by
      missingColumns.created_by.forEach(table => {
        console.log(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS created_by UUID;`);
      });

      // Add updated_by
      missingColumns.updated_by.forEach(table => {
        console.log(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS updated_by UUID;`);
      });

      console.log('');
      console.log('COMMIT;');
    }

    await client.end();
    console.log(`\n${colors.green}✅ Column check complete!${colors.reset}\n`);

  } catch (error) {
    console.error(`\n${colors.red}✗${colors.reset} Error: ${error.message}\n`);
    await client.end();
    process.exit(1);
  }
}

checkMissingColumns();

