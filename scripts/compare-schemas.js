#!/usr/bin/env node

/**
 * TrueVow SaaS Admin - Schema Comparison Tool
 * 
 * Compares existing database tables with proposed schema
 * Identifies: missing tables, missing fields, name mismatches, normalization issues
 */

require('dotenv').config({ path: '.env.local' });
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

// Colors
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

// Parse connection string
function parseSupabaseUrl(url) {
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) throw new Error('Invalid URL format');
  
  let password = match[2];
  try { password = decodeURIComponent(password); } catch (e) {}
  
  return {
    user: match[1],
    password: password,
    host: match[3],
    port: parseInt(match[4]),
    database: match[5]
  };
}

// Proposed schema tables (from 004_saas_admin_schema_improved.sql)
const PROPOSED_TABLES = {
  'tenant_accounts': 'Core tenant registry',
  'tenant_addresses': 'Normalized addresses',
  'tenant_contacts': 'Normalized contacts',
  'tenant_users': 'Staff/attorneys',
  'tenant_bar_associations': 'Bar associations',
  'tenant_settings': 'Tenant settings',
  'tenant_integrations': 'Third-party integrations',
  'subscription_plans': 'Product catalog',
  'subscription_plan_features': 'Plan features',
  'subscription_tenants': 'Active subscriptions',
  'subscription_history': 'Subscription audit trail',
  'billing_invoices': 'Invoices',
  'billing_invoice_line_items': 'Invoice line items',
  'billing_payments': 'Payment transactions',
  'usage_metrics': 'Usage tracking',
  'system_admin_users': 'Admin users',
  'system_audit_log': 'Audit log',
  'system_feature_flags': 'Feature flags',
  'system_health_checks': 'Health monitoring',
  'system_notifications': 'Notification queue'
};

// Table name mappings (existing → proposed)
const TABLE_MAPPINGS = {
  'core_tenants': 'tenant_accounts',
  'core_users': 'tenant_users',
  'core_contacts': 'tenant_contacts',
  'pricing_tiers': 'subscription_plans',
  'pricing_subscriptions': 'subscription_tenants',
  'billing_transactions': 'billing_payments',
  'config_feature_flags': 'system_feature_flags',
  'config_tenant_settings': 'tenant_settings',
  'audit_log': 'system_audit_log',
  'notifications': 'system_notifications',
  'billing_usage_events': 'usage_metrics'
};

async function compareSchemas() {
  console.log(`\n${colors.cyan}🔍 Comparing Existing vs Proposed Schema...${colors.reset}\n`);

  let client;
  try {
    // Connect
    const dbUrl = process.env.ADMIN_DATABASE_URL || 
                  process.env.MARKETING_DATABASE_URL ||
                  process.env.DATABASE_URL;
    
    if (!dbUrl) throw new Error('No database URL found');
    
    const config = parseSupabaseUrl(dbUrl);
    client = new Client({ ...config, ssl: { rejectUnauthorized: false } });
    await client.connect();
    console.log(`${colors.green}✓${colors.reset} Connected\n`);

    // Get all existing tables
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    const existingTables = tablesResult.rows.map(r => r.table_name);
    console.log(`${colors.green}✓${colors.reset} Found ${existingTables.length} existing tables\n`);

    // Analysis
    const analysis = {
      existingTableCount: existingTables.length,
      proposedTableCount: Object.keys(PROPOSED_TABLES).length,
      tablesToRename: [],
      tablesToCreate: [],
      tablesThatMatch: [],
      tablesExtraInExisting: [],
      fieldComparisons: {}
    };

    // Check each proposed table
    for (const [proposedTable, description] of Object.entries(PROPOSED_TABLES)) {
      // Check if exists with same name
      if (existingTables.includes(proposedTable)) {
        analysis.tablesThatMatch.push(proposedTable);
        console.log(`${colors.green}✓${colors.reset} ${proposedTable} - EXISTS\n`);
        continue;
      }

      // Check if exists with different name
      const mappedName = Object.keys(TABLE_MAPPINGS).find(
        existing => TABLE_MAPPINGS[existing] === proposedTable
      );

      if (mappedName && existingTables.includes(mappedName)) {
        analysis.tablesToRename.push({
          from: mappedName,
          to: proposedTable,
          reason: 'Standardize naming'
        });
        console.log(`${colors.yellow}⚠${colors.reset} ${mappedName} → ${proposedTable} (needs rename)\n`);
        continue;
      }

      // Table doesn't exist
      analysis.tablesToCreate.push({
        name: proposedTable,
        description: description
      });
      console.log(`${colors.red}✗${colors.reset} ${proposedTable} - MISSING (needs creation)\n`);
    }

    // Find extra tables in existing (not in proposed)
    for (const existingTable of existingTables) {
      const isProposed = Object.keys(PROPOSED_TABLES).includes(existingTable);
      const isMapped = Object.keys(TABLE_MAPPINGS).includes(existingTable);
      
      if (!isProposed && !isMapped) {
        analysis.tablesExtraInExisting.push(existingTable);
      }
    }

    // Detailed field comparison for key tables
    console.log(`\n${colors.cyan}📋 Detailed Field Comparison:${colors.reset}\n`);

    // Compare core_tenants vs tenant_accounts
    if (existingTables.includes('core_tenants')) {
      const coreTenantsCols = await client.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = 'core_tenants'
        ORDER BY ordinal_position
      `);

      analysis.fieldComparisons['core_tenants'] = {
        existingColumns: coreTenantsCols.rows.map(c => c.column_name),
        proposedTable: 'tenant_accounts',
        needsAnalysis: true
      };

      console.log(`${colors.yellow}core_tenants${colors.reset} (${coreTenantsCols.rows.length} columns)`);
      console.log(`  Columns: ${coreTenantsCols.rows.map(c => c.column_name).join(', ')}\n`);
    }

    // Save analysis
    const reportPath = path.join(__dirname, '../docs/SCHEMA_COMPARISON_REPORT.json');
    fs.writeFileSync(reportPath, JSON.stringify(analysis, null, 2));
    console.log(`${colors.green}✓${colors.reset} Analysis saved to: ${colors.cyan}docs/SCHEMA_COMPARISON_REPORT.json${colors.reset}\n`);

    // Summary
    console.log(`${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.cyan}📊 COMPARISON SUMMARY${colors.reset}\n`);
    console.log(`Existing Tables: ${analysis.existingTableCount}`);
    console.log(`Proposed Tables: ${analysis.proposedTableCount}`);
    console.log(`\n${colors.green}Tables that match:${colors.reset} ${analysis.tablesThatMatch.length}`);
    console.log(`${colors.yellow}Tables to rename:${colors.reset} ${analysis.tablesToRename.length}`);
    console.log(`${colors.red}Tables to create:${colors.reset} ${analysis.tablesToCreate.length}`);
    console.log(`Extra tables (not in proposed): ${analysis.tablesExtraInExisting.length}\n`);

    await client.end();

  } catch (error) {
    console.error(`${colors.red}✗${colors.reset} Error: ${error.message}\n`);
    if (client) await client.end();
    process.exit(1);
  }
}

compareSchemas();

