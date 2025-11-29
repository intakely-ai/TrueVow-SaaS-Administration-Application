#!/usr/bin/env node

/**
 * TrueVow - Cross-Database Schema Comparison
 * 
 * Compares SaaS Admin database with Tenant Application database
 * Identifies naming inconsistencies, redundant fields, and mapping opportunities
 * 
 * Usage:
 *   node scripts/compare-saas-admin-vs-tenant.js [tenant-slug]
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

async function compareDatabases(tenantSlugOrUrl) {
  console.log(`\n${colors.cyan}🔍 Comparing SaaS Admin vs Tenant Database...${colors.reset}\n`);

  // Load existing reports
  let adminSchema, tenantSchema;

  try {
    const adminReportPath = path.join(__dirname, '../docs/EXISTING_SCHEMA_REPORT.json');
    const tenantReportPath = path.join(__dirname, '../docs/TENANT_DATABASE_SCHEMA_REPORT.json');

    if (!fs.existsSync(adminReportPath)) {
      throw new Error('SaaS Admin schema report not found. Run: npm run inspect-schema');
    }
    adminSchema = JSON.parse(fs.readFileSync(adminReportPath));

    if (!fs.existsSync(tenantReportPath)) {
      throw new Error('Tenant database schema report not found. Run: npm run inspect-tenant-db [tenant-slug]');
    }
    tenantSchema = JSON.parse(fs.readFileSync(tenantReportPath));

  } catch (error) {
    console.error(`${colors.red}✗${colors.reset} ${error.message}\n`);
    process.exit(1);
  }

  // Comparison analysis
  const comparison = {
    adminTables: adminSchema.tables.length,
    tenantTables: tenantSchema.tables.length,
    namingInconsistencies: [],
    redundantFields: [],
    mappingOpportunities: [],
    recommendations: []
  };

  // Analyze table naming patterns
  console.log(`${colors.cyan}Analyzing naming patterns...${colors.reset}\n`);

  const adminPrefixes = {};
  const tenantPrefixes = {};

  adminSchema.tables.forEach(table => {
    const prefix = table.name.split('_')[0] + '_';
    if (!adminPrefixes[prefix]) adminPrefixes[prefix] = [];
    adminPrefixes[prefix].push(table.name);
  });

  tenantSchema.tables.forEach(table => {
    const prefix = table.name.split('_')[0] + '_';
    if (!tenantPrefixes[prefix]) tenantPrefixes[prefix] = [];
    tenantPrefixes[prefix].push(table.name);
  });

  console.log(`${colors.yellow}SaaS Admin Prefixes:${colors.reset}`);
  Object.keys(adminPrefixes).sort().forEach(prefix => {
    console.log(`  ${prefix} (${adminPrefixes[prefix].length} tables)`);
  });

  console.log(`\n${colors.yellow}Tenant App Prefixes:${colors.reset}`);
  Object.keys(tenantPrefixes).sort().forEach(prefix => {
    console.log(`  ${prefix} (${tenantPrefixes[prefix].length} tables)`);
  });

  // Find similar tables (potential overlaps)
  console.log(`\n${colors.cyan}Finding potential overlaps...${colors.reset}\n`);

  const adminTableNames = adminSchema.tables.map(t => t.name.toLowerCase());
  const tenantTableNames = tenantSchema.tables.map(t => t.name.toLowerCase());

  // Look for similar table names
  tenantTableNames.forEach(tenantTable => {
    // Check for exact matches
    if (adminTableNames.includes(tenantTable)) {
      comparison.redundantFields.push({
        type: 'exact_match',
        adminTable: tenantTable,
        tenantTable: tenantTable,
        issue: 'Same table name in both databases - may be redundant'
      });
    }

    // Check for similar names (without prefix)
    const tenantBase = tenantTable.replace(/^(core_|tenant_|pricing_|billing_|config_|system_|integration_|support_|referral_|analytics_|channel_)/, '');
    adminTableNames.forEach(adminTable => {
      const adminBase = adminTable.replace(/^(core_|tenant_|pricing_|billing_|config_|system_|integration_|support_|referral_|analytics_|channel_)/, '');
      if (tenantBase === adminBase && tenantTable !== adminTable) {
        comparison.namingInconsistencies.push({
          adminTable: adminTable,
          tenantTable: tenantTable,
          issue: 'Same base name but different prefixes'
        });
      }
    });
  });

  // Field name comparison for key tables
  console.log(`\n${colors.cyan}Comparing field names in key tables...${colors.reset}\n`);

  // Find users/contacts/addresses tables
  const keyTables = ['core_users', 'core_contacts', 'core_addresses', 'cases', 'matters'];
  
  keyTables.forEach(keyTable => {
    const adminTable = adminSchema.tables.find(t => 
      t.name.toLowerCase().includes(keyTable)
    );
    const tenantTable = tenantSchema.tables.find(t => 
      t.name.toLowerCase().includes(keyTable)
    );

    if (adminTable && tenantTable) {
      const adminFields = adminTable.columns.map(c => c.column_name.toLowerCase());
      const tenantFields = tenantTable.columns.map(c => c.column_name.toLowerCase());

      const commonFields = adminFields.filter(f => tenantFields.includes(f));
      const adminOnlyFields = adminFields.filter(f => !tenantFields.includes(f));
      const tenantOnlyFields = tenantFields.filter(f => !adminFields.includes(f));

      comparison.mappingOpportunities.push({
        adminTable: adminTable.name,
        tenantTable: tenantTable.name,
        commonFields: commonFields,
        adminOnlyFields: adminOnlyFields,
        tenantOnlyFields: tenantOnlyFields
      });

      console.log(`${colors.yellow}${keyTable}:${colors.reset}`);
      console.log(`  Admin: ${adminTable.name} (${adminFields.length} fields)`);
      console.log(`  Tenant: ${tenantTable.name} (${tenantFields.length} fields)`);
      console.log(`  Common: ${commonFields.length} fields`);
      console.log(`  Admin-only: ${adminOnlyFields.length} fields`);
      console.log(`  Tenant-only: ${tenantOnlyFields.length} fields\n`);
    }
  });

  // Generate recommendations
  if (comparison.namingInconsistencies.length > 0) {
    comparison.recommendations.push({
      priority: 'HIGH',
      issue: 'Naming inconsistencies found',
      action: 'Standardize table names to use consistent prefixes across both databases'
    });
  }

  if (comparison.redundantFields.length > 0) {
    comparison.recommendations.push({
      priority: 'MEDIUM',
      issue: 'Potential redundant tables',
      action: 'Review and define master data source for each table'
    });
  }

  // Save comparison report
  const reportPath = path.join(__dirname, '../docs/CROSS_DATABASE_COMPARISON_REPORT.json');
  fs.writeFileSync(reportPath, JSON.stringify(comparison, null, 2));
  console.log(`${colors.green}✓${colors.reset} Comparison report saved to: ${colors.cyan}docs/CROSS_DATABASE_COMPARISON_REPORT.json${colors.reset}\n`);

  // Summary
  console.log(`${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.cyan}📊 COMPARISON SUMMARY${colors.reset}\n`);
  console.log(`SaaS Admin Tables: ${comparison.adminTables}`);
  console.log(`Tenant App Tables: ${comparison.tenantTables}`);
  console.log(`Naming Inconsistencies: ${comparison.namingInconsistencies.length}`);
  console.log(`Potential Redundancies: ${comparison.redundantFields.length}`);
  console.log(`Mapping Opportunities: ${comparison.mappingOpportunities.length}`);
  console.log(`Recommendations: ${comparison.recommendations.length}\n`);
}

// Get command line argument
const tenantSlugOrUrl = process.argv[2];

// Run comparison
compareDatabases(tenantSlugOrUrl);

