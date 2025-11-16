#!/usr/bin/env node

/**
 * TrueVow SaaS Admin - Inspect Existing Database Schema
 * 
 * Connects to Supabase and lists all existing tables, columns, and relationships
 * 
 * Usage:
 *   node scripts/inspect-existing-schema.js
 */

require('dotenv').config({ path: '.env.local' });

const { Client } = require('pg');
const readline = require('readline');
const fs = require('fs');
const path = require('path');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  gray: '\x1b[90m',
  white: '\x1b[37m'
};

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
  // Handle both URL-encoded and plain passwords
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) {
    throw new Error('Invalid Supabase URL format. Expected: postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres');
  }
  
  // Decode password if it's URL-encoded
  let password = match[2];
  try {
    // Try to decode if it's URL-encoded
    password = decodeURIComponent(password);
  } catch (e) {
    // If decoding fails, use as-is
  }
  
  return {
    user: match[1],
    password: password,
    host: match[3],
    port: parseInt(match[4]),
    database: match[5]
  };
}

// Main inspection function
async function inspectSchema() {
  console.log(`\n${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.green}║   🔍  INSPECTING EXISTING DATABASE SCHEMA  🔍              ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

  let client;

  try {
    // Step 1: Get database connection
    console.log(`${colors.cyan}Step 1: Connecting to database...${colors.reset}\n`);

    // Try multiple environment variable names
    let dbUrl = process.env.ADMIN_DATABASE_URL || 
                process.env.MARKETING_DATABASE_URL ||
                process.env.DATABASE_URL || 
                process.env.ADMIN_SUPABASE_URL;

    // If we have Supabase URL but not connection string, try to construct it
    if (!dbUrl && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const projectRef = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
      const dbPassword = process.env.Database_Password || process.env.ADMIN_DB_PASSWORD;
      
      if (projectRef && dbPassword) {
        dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${projectRef}.supabase.co:5432/postgres`;
        console.log(`${colors.green}✓${colors.reset} Constructed database URL from environment variables\n`);
      }
    }

    if (!dbUrl) {
      console.log(`${colors.yellow}⚠${colors.reset} No database URL found in environment variables.\n`);
      console.log(`${colors.gray}Looking for: ADMIN_DATABASE_URL, MARKETING_DATABASE_URL, DATABASE_URL, or ADMIN_SUPABASE_URL${colors.reset}\n`);
      console.log(`${colors.gray}You can find this in Supabase Dashboard → Settings → Database → Connection string (URI)${colors.reset}\n`);
      dbUrl = await prompt(`${colors.cyan}Enter Database Connection URL:${colors.reset} `);
      
      if (!dbUrl) {
        throw new Error('Database URL is required');
      }
    } else {
      console.log(`${colors.green}✓${colors.reset} Found database URL in environment\n`);
    }

    const connectionConfig = parseSupabaseUrl(dbUrl);
    client = new Client({
      ...connectionConfig,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000
    });

    await client.connect();
    console.log(`${colors.green}✓${colors.reset} Connected to ${connectionConfig.host}\n`);

    // Step 2: Get all tables
    console.log(`${colors.cyan}Step 2: Fetching all tables...${colors.reset}\n`);

    const tablesResult = await client.query(`
      SELECT 
        table_name,
        table_type
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type IN ('BASE TABLE', 'VIEW')
      ORDER BY table_type, table_name
    `);

    const tables = tablesResult.rows.filter(r => r.table_type === 'BASE TABLE');
    const views = tablesResult.rows.filter(r => r.table_type === 'VIEW');

    console.log(`${colors.green}✓${colors.reset} Found ${tables.length} tables and ${views.length} views\n`);

    // Step 3: Get detailed table information
    console.log(`${colors.cyan}Step 3: Analyzing table structures...${colors.reset}\n`);

    const schemaReport = {
      tables: [],
      views: [],
      totalTables: tables.length,
      totalViews: views.length,
      timestamp: new Date().toISOString()
    };

    // Analyze each table
    for (const table of tables) {
      const tableName = table.table_name;

      // Get columns
      const columnsResult = await client.query(`
        SELECT 
          column_name,
          data_type,
          is_nullable,
          column_default,
          character_maximum_length
        FROM information_schema.columns
        WHERE table_schema = 'public' 
          AND table_name = $1
        ORDER BY ordinal_position
      `, [tableName]);

      // Get primary keys
      const pkResult = await client.query(`
        SELECT column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_schema = 'public'
          AND tc.table_name = $1
          AND tc.constraint_type = 'PRIMARY KEY'
        ORDER BY kcu.ordinal_position
      `, [tableName]);

      // Get foreign keys
      const fkResult = await client.query(`
        SELECT
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name,
          tc.constraint_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_schema = 'public'
          AND tc.table_name = $1
      `, [tableName]);

      // Get indexes
      const indexesResult = await client.query(`
        SELECT
          indexname,
          indexdef
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = $1
        ORDER BY indexname
      `, [tableName]);

      schemaReport.tables.push({
        name: tableName,
        columns: columnsResult.rows,
        primaryKeys: pkResult.rows.map(r => r.column_name),
        foreignKeys: fkResult.rows,
        indexes: indexesResult.rows,
        columnCount: columnsResult.rows.length
      });
    }

    // Analyze views
    for (const view of views) {
      const viewName = view.table_name;

      const viewDefResult = await client.query(`
        SELECT definition
        FROM pg_views
        WHERE schemaname = 'public'
          AND viewname = $1
      `, [viewName]);

      schemaReport.views.push({
        name: viewName,
        definition: viewDefResult.rows[0]?.definition || 'N/A'
      });
    }

    // Step 4: Display results
    console.log(`${colors.bright}${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.green}   📊  SCHEMA INSPECTION COMPLETE  📊${colors.reset}\n`);

    console.log(`${colors.yellow}📋 SUMMARY:${colors.reset}`);
    console.log(`  ${colors.white}Total Tables:${colors.reset} ${colors.green}${schemaReport.totalTables}${colors.reset}`);
    console.log(`  ${colors.white}Total Views:${colors.reset} ${colors.green}${schemaReport.totalViews}${colors.reset}\n`);

    // Group tables by prefix
    const tableGroups = {
      'tenant_': [],
      'subscription_': [],
      'billing_': [],
      'usage_': [],
      'system_': [],
      'other': []
    };

    schemaReport.tables.forEach(table => {
      if (table.name.startsWith('tenant_')) {
        tableGroups['tenant_'].push(table);
      } else if (table.name.startsWith('subscription_')) {
        tableGroups['subscription_'].push(table);
      } else if (table.name.startsWith('billing_')) {
        tableGroups['billing_'].push(table);
      } else if (table.name.startsWith('usage_')) {
        tableGroups['usage_'].push(table);
      } else if (table.name.startsWith('system_')) {
        tableGroups['system_'].push(table);
      } else {
        tableGroups['other'].push(table);
      }
    });

    // Display tables by group
    for (const [group, groupTables] of Object.entries(tableGroups)) {
      if (groupTables.length > 0) {
        const groupName = group === 'other' ? 'OTHER TABLES' : group.toUpperCase().replace('_', ' ').trim();
        console.log(`${colors.yellow}${groupName} (${groupTables.length} tables):${colors.reset}`);
        groupTables.forEach(table => {
          console.log(`  ${colors.green}✓${colors.reset} ${colors.gray}${table.name}${colors.reset} (${table.columnCount} columns)`);
        });
        console.log('');
      }
    }

    // Display views
    if (schemaReport.views.length > 0) {
      console.log(`${colors.yellow}VIEWS (${schemaReport.views.length}):${colors.reset}`);
      schemaReport.views.forEach(view => {
        console.log(`  ${colors.green}✓${colors.reset} ${colors.gray}${view.name}${colors.reset}`);
      });
      console.log('');
    }

    // Step 5: Save detailed report to file
    const reportPath = path.join(__dirname, '../docs/EXISTING_SCHEMA_REPORT.json');
    fs.writeFileSync(reportPath, JSON.stringify(schemaReport, null, 2));
    console.log(`${colors.green}✓${colors.reset} Detailed report saved to: ${colors.cyan}docs/EXISTING_SCHEMA_REPORT.json${colors.reset}\n`);

    // Step 6: Show table details (first 5 tables as sample)
    console.log(`${colors.cyan}Sample Table Details (first 5):${colors.reset}\n`);
    schemaReport.tables.slice(0, 5).forEach(table => {
      console.log(`${colors.white}${table.name}:${colors.reset}`);
      console.log(`  ${colors.gray}Columns: ${table.columns.map(c => c.column_name).join(', ')}${colors.reset}`);
      if (table.primaryKeys.length > 0) {
        console.log(`  ${colors.gray}Primary Keys: ${table.primaryKeys.join(', ')}${colors.reset}`);
      }
      if (table.foreignKeys.length > 0) {
        console.log(`  ${colors.gray}Foreign Keys: ${table.foreignKeys.map(fk => `${fk.column_name} → ${fk.foreign_table_name}.${fk.foreign_column_name}`).join(', ')}${colors.reset}`);
      }
      console.log('');
    });

    console.log(`${colors.bright}${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`\n${colors.bright}${colors.green}✅  INSPECTION COMPLETE  ✅${colors.reset}\n`);

    await client.end();

  } catch (error) {
    console.error(`\n${colors.red}✗ Inspection failed:${colors.reset} ${error.message}\n`);
    if (client) await client.end();
    process.exit(1);
  }
}

// Run inspection
inspectSchema();

