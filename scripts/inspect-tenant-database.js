#!/usr/bin/env node

/**
 * TrueVow SaaS Admin - Inspect Tenant Application Database Schema
 * 
 * Connects to a tenant database and lists all tables, columns, and relationships
 * Compares with SaaS Admin database to identify naming inconsistencies
 * 
 * Usage:
 *   node scripts/inspect-tenant-database.js [tenant-slug]
 *   OR
 *   node scripts/inspect-tenant-database.js [connection-url]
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
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) {
    throw new Error('Invalid Supabase URL format. Expected: postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres');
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

// Get tenant database URL from SaaS Admin database
async function getTenantDatabaseUrl(tenantSlug, adminClient) {
  try {
    const result = await adminClient.query(`
      SELECT tenant_database_url, firm_name, tenant_id
      FROM core_tenants
      WHERE slug = $1
      LIMIT 1
    `, [tenantSlug]);

    if (result.rows.length === 0) {
      throw new Error(`Tenant not found: ${tenantSlug}`);
    }

    return {
      url: result.rows[0].tenant_database_url,
      firmName: result.rows[0].firm_name,
      tenantId: result.rows[0].tenant_id
    };
  } catch (error) {
    throw new Error(`Failed to get tenant database URL: ${error.message}`);
  }
}

// Main inspection function
async function inspectTenantDatabase(tenantSlugOrUrl) {
  console.log(`\n${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.green}║   🔍  INSPECTING TENANT DATABASE SCHEMA  🔍                 ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

  let tenantClient;
  let adminClient;

  try {
    // Step 1: Get tenant database connection
    console.log(`${colors.cyan}Step 1: Connecting to tenant database...${colors.reset}\n`);

    let tenantDbUrl;

    // First, try environment variables for tenant database
    // Note: .env.local may have duplicate MARKETING_DATABASE_URL - 
    // tenant one is typically the second one or has different project ID
    tenantDbUrl = process.env.TENANT_DATABASE_URL || 
                  process.env.TENANT_DB_URL ||
                  process.env.TENANT_SUPABASE_URL;
    
    // If MARKETING_DATABASE_URL exists and contains 'flhnyyreaxkmwmexchla' (tenant project), use it
    if (!tenantDbUrl && process.env.MARKETING_DATABASE_URL) {
      const marketingUrl = process.env.MARKETING_DATABASE_URL;
      // Check if it's the tenant database (different project ID than admin)
      if (marketingUrl.includes('flhnyyreaxkmwmexchla')) {
        tenantDbUrl = marketingUrl;
        console.log(`${colors.green}✓${colors.reset} Using tenant database from MARKETING_DATABASE_URL\n`);
      }
    }

    // Check if it's a connection URL or tenant slug
    if (tenantSlugOrUrl && tenantSlugOrUrl.startsWith('postgresql://')) {
      tenantDbUrl = tenantSlugOrUrl;
      console.log(`${colors.green}✓${colors.reset} Using provided connection URL\n`);
    } else if (tenantDbUrl) {
      console.log(`${colors.green}✓${colors.reset} Found tenant database URL in environment variables\n`);
    } else if (tenantSlugOrUrl) {
      // Connect to admin database first to get tenant database URL
      const adminDbUrl = process.env.ADMIN_DATABASE_URL || 
                        process.env.MARKETING_DATABASE_URL ||
                        process.env.DATABASE_URL;
      
      if (!adminDbUrl) {
        throw new Error('Admin database URL required to look up tenant');
      }

      const adminConfig = parseSupabaseUrl(adminDbUrl);
      adminClient = new Client({
        ...adminConfig,
        ssl: { rejectUnauthorized: false },
        connectionTimeoutMillis: 10000
      });

      await adminClient.connect();
      console.log(`${colors.green}✓${colors.reset} Connected to admin database\n`);

      const tenantInfo = await getTenantDatabaseUrl(tenantSlugOrUrl, adminClient);
      tenantDbUrl = tenantInfo.url;
      console.log(`${colors.green}✓${colors.reset} Found tenant: ${colors.cyan}${tenantInfo.firmName}${colors.reset} (${tenantInfo.tenantId})\n`);
    } else {
      // Prompt for connection URL
      console.log(`${colors.yellow}⚠${colors.reset} No tenant identifier provided.\n`);
      tenantDbUrl = await prompt(`${colors.cyan}Enter Tenant Database Connection URL:${colors.reset} `);
      
      if (!tenantDbUrl) {
        throw new Error('Tenant database URL is required');
      }
    }

    const connectionConfig = parseSupabaseUrl(tenantDbUrl);
    tenantClient = new Client({
      ...connectionConfig,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000
    });

    await tenantClient.connect();
    console.log(`${colors.green}✓${colors.reset} Connected to tenant database: ${connectionConfig.host}\n`);

    // Step 2: Get all tables
    console.log(`${colors.cyan}Step 2: Fetching all tables...${colors.reset}\n`);

    const tablesResult = await tenantClient.query(`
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
      tenantSlug: tenantSlugOrUrl,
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
      const columnsResult = await tenantClient.query(`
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
      const pkResult = await tenantClient.query(`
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
      const fkResult = await tenantClient.query(`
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

      const viewDefResult = await tenantClient.query(`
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
    console.log(`${colors.bright}${colors.green}   📊  TENANT DATABASE INSPECTION COMPLETE  📊${colors.reset}\n`);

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

    // Step 5: Save detailed report to file
    const reportPath = path.join(__dirname, '../docs/TENANT_DATABASE_SCHEMA_REPORT.json');
    fs.writeFileSync(reportPath, JSON.stringify(schemaReport, null, 2));
    console.log(`${colors.green}✓${colors.reset} Detailed report saved to: ${colors.cyan}docs/TENANT_DATABASE_SCHEMA_REPORT.json${colors.reset}\n`);

    // Step 6: Show sample table details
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

    await tenantClient.end();
    if (adminClient) await adminClient.end();

    return schemaReport;

  } catch (error) {
    console.error(`\n${colors.red}✗ Inspection failed:${colors.reset} ${error.message}\n`);
    if (tenantClient) await tenantClient.end();
    if (adminClient) await adminClient.end();
    process.exit(1);
  }
}

// Get command line argument
const tenantSlugOrUrl = process.argv[2];

// Run inspection
inspectTenantDatabase(tenantSlugOrUrl);

