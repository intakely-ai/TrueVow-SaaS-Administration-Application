#!/usr/bin/env node

/**
 * TrueVow SaaS Admin - Inspect Marketing Website Database Schema
 * 
 * Connects to Marketing Website database and lists all tables, columns, and relationships
 * 
 * Usage:
 *   node scripts/inspect-marketing-database.js
 */

require('dotenv').config({ path: '.env.local' });

const { Client } = require('pg');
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

// Extract connection string components
function parseSupabaseUrl(url) {
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) {
    throw new Error('Invalid Supabase URL format');
  }
  
  let password = match[2];
  try {
    password = decodeURIComponent(password);
  } catch (e) {}
  
  return {
    user: match[1],
    password: password,
    host: match[3],
    port: parseInt(match[4]),
    database: match[5]
  };
}

// Main inspection function
async function inspectMarketingDatabase() {
  console.log(`\n${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.green}║   🔍  INSPECTING MARKETING DATABASE SCHEMA  🔍              ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

  let client;

  try {
    // Step 1: Get database connection
    console.log(`${colors.cyan}Step 1: Connecting to Marketing database...${colors.reset}\n`);

    // Try to find Marketing database URL
    // Note: .env.local has multiple MARKETING_DATABASE_URL entries
    // Marketing Website database has project ID: napwpkagxzqfpbearkjs
    let dbUrl = process.env.MARKETING_DATABASE_URL;

    // Check if MARKETING_DATABASE_URL points to Marketing database (napwpkagxzqfpbearkjs)
    // If not, try to construct it or use a different env var
    if (dbUrl && dbUrl.includes('napwpkagxzqfpbearkjs')) {
      console.log(`${colors.green}✓${colors.reset} Found Marketing Website database URL\n`);
    } else if (dbUrl && (dbUrl.includes('jahhqcypxjkxwrfzpyxd') || dbUrl.includes('flhnyyreaxkmwmexchla'))) {
      // MARKETING_DATABASE_URL points to SaaS Admin or Tenant, not Marketing
      // Try to construct Marketing database URL
      const marketingProjectId = 'napwpkagxzqfpbearkjs';
      const dbPassword = process.env.Database_Password || 'Intakely%40786';
      dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${marketingProjectId}.supabase.co:5432/postgres`;
      console.log(`${colors.yellow}⚠${colors.reset} Constructed Marketing database URL from project ID\n`);
    } else if (!dbUrl) {
      // Try to construct from project ID
      const marketingProjectId = 'napwpkagxzqfpbearkjs';
      const dbPassword = process.env.Database_Password || 'Intakely%40786';
      dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${marketingProjectId}.supabase.co:5432/postgres`;
      console.log(`${colors.yellow}⚠${colors.reset} Constructed Marketing database URL\n`);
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
      databaseType: 'marketing',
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

      schemaReport.tables.push({
        name: tableName,
        columns: columnsResult.rows,
        primaryKeys: pkResult.rows.map(r => r.column_name),
        foreignKeys: fkResult.rows,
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
    console.log(`${colors.bright}${colors.green}   📊  MARKETING DATABASE INSPECTION COMPLETE  📊${colors.reset}\n`);

    console.log(`${colors.yellow}📋 SUMMARY:${colors.reset}`);
    console.log(`  ${colors.white}Total Tables:${colors.reset} ${colors.green}${schemaReport.totalTables}${colors.reset}`);
    console.log(`  ${colors.white}Total Views:${colors.reset} ${colors.green}${schemaReport.totalViews}${colors.reset}\n`);

    // Group tables by prefix
    const tableGroups = {};
    schemaReport.tables.forEach(table => {
      const prefix = table.name.split('_')[0] + '_';
      if (!tableGroups[prefix]) {
        tableGroups[prefix] = [];
      }
      tableGroups[prefix].push(table);
    });

    // Display tables by group
    for (const [group, groupTables] of Object.entries(tableGroups)) {
      if (groupTables.length > 0) {
        const groupName = group.toUpperCase().replace('_', ' ').trim();
        console.log(`${colors.yellow}${groupName} (${groupTables.length} tables):${colors.reset}`);
        groupTables.forEach(table => {
          console.log(`  ${colors.green}✓${colors.reset} ${colors.gray}${table.name}${colors.reset} (${table.columnCount} columns)`);
        });
        console.log('');
      }
    }

    // Look for demo/application related tables
    const demoTables = schemaReport.tables.filter(t => 
      t.name.toLowerCase().includes('demo') || 
      t.name.toLowerCase().includes('application') ||
      t.name.toLowerCase().includes('request') ||
      t.name.toLowerCase().includes('lead') ||
      t.name.toLowerCase().includes('contact')
    );

    if (demoTables.length > 0) {
      console.log(`${colors.cyan}📋 Demo/Application Related Tables:${colors.reset}`);
      demoTables.forEach(table => {
        console.log(`  ${colors.green}✓${colors.reset} ${colors.gray}${table.name}${colors.reset} (${table.columnCount} columns)`);
      });
      console.log('');
    }

    // Step 5: Save detailed report to file
    const reportPath = path.join(__dirname, '../docs/MARKETING_DATABASE_SCHEMA_REPORT.json');
    fs.writeFileSync(reportPath, JSON.stringify(schemaReport, null, 2));
    console.log(`${colors.green}✓${colors.reset} Detailed report saved to: ${colors.cyan}docs/MARKETING_DATABASE_SCHEMA_REPORT.json${colors.reset}\n`);

    await client.end();

    return schemaReport;

  } catch (error) {
    console.error(`\n${colors.red}✗ Inspection failed:${colors.reset} ${error.message}\n`);
    if (client) await client.end();
    process.exit(1);
  }
}

// Run inspection
inspectMarketingDatabase();

