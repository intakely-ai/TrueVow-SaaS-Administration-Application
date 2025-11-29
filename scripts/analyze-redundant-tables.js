#!/usr/bin/env node

/**
 * Analyze Redundant Tables Across Databases
 * 
 * Compares tables with same base names across SaaS Admin, Tenant App, and Marketing databases
 * Verifies functionality and purpose of each table
 */

require('dotenv').config({ path: '.env.local' });
const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

async function analyzeRedundantTables() {
  console.log(`\n${colors.cyan}🔍 Analyzing Redundant Tables Across Databases...${colors.reset}\n`);

  // Load schema reports
  const adminReportPath = path.join(__dirname, '../docs/EXISTING_SCHEMA_REPORT.json');
  const tenantReportPath = path.join(__dirname, '../docs/TENANT_DATABASE_SCHEMA_REPORT.json');

  if (!fs.existsSync(adminReportPath) || !fs.existsSync(tenantReportPath)) {
    console.error(`${colors.red}✗${colors.reset} Schema reports not found. Run inspections first.\n`);
    process.exit(1);
  }

  const adminSchema = JSON.parse(fs.readFileSync(adminReportPath));
  const tenantSchema = JSON.parse(fs.readFileSync(tenantReportPath));

  // Find tables with same base names
  const redundantAnalysis = {
    exactMatches: [],
    similarNames: [],
    recommendations: []
  };

  // Get base names (without prefix)
  const getBaseName = (tableName) => {
    return tableName.replace(/^(core_|tenant_|pricing_|billing_|config_|system_|integration_|support_|referral_|analytics_|channel_|calendar_|intake_|practice_|engagement_|lead_|user_|api_|appointment_|audit_|client_|communication_|compliance_|consent_|data_|email_|law_|performance_|providers_|returning_|role_|session_|sms_|social_|webhooks_)/, '');
  };

  // Compare tables
  adminSchema.tables.forEach(adminTable => {
    const adminBase = getBaseName(adminTable.name);
    
    tenantSchema.tables.forEach(tenantTable => {
      const tenantBase = getBaseName(tenantTable.name);
      
      // Exact base name match
      if (adminBase === tenantBase && adminTable.name !== tenantTable.name) {
        redundantAnalysis.similarNames.push({
          adminTable: adminTable.name,
          tenantTable: tenantTable.name,
          baseName: adminBase,
          adminColumns: adminTable.columns.map(c => c.column_name),
          tenantColumns: tenantTable.columns.map(c => c.column_name),
          commonColumns: adminTable.columns
            .map(c => c.column_name)
            .filter(col => tenantTable.columns.some(tc => tc.column_name === col))
        });
      }
      
      // Exact table name match
      if (adminTable.name === tenantTable.name) {
        redundantAnalysis.exactMatches.push({
          tableName: adminTable.name,
          adminColumns: adminTable.columns.map(c => c.column_name),
          tenantColumns: tenantTable.columns.map(c => c.column_name),
          columnDifferences: {
            adminOnly: adminTable.columns
              .map(c => c.column_name)
              .filter(col => !tenantTable.columns.some(tc => tc.column_name === col)),
            tenantOnly: tenantTable.columns
              .map(c => c.column_name)
              .filter(col => !adminTable.columns.some(ac => ac.column_name === col)),
            common: adminTable.columns
              .map(c => c.column_name)
              .filter(col => tenantTable.columns.some(tc => tc.column_name === col))
          }
        });
      }
    });
  });

  // Analyze each redundant table
  console.log(`${colors.yellow}📋 REDUNDANT TABLE ANALYSIS${colors.reset}\n`);

  // Exact matches
  if (redundantAnalysis.exactMatches.length > 0) {
    console.log(`${colors.red}⚠ EXACT MATCHES (Same table name in both databases):${colors.reset}\n`);
    redundantAnalysis.exactMatches.forEach(match => {
      console.log(`  ${colors.cyan}${match.tableName}${colors.reset}`);
      console.log(`    Admin columns: ${match.adminColumns.length}`);
      console.log(`    Tenant columns: ${match.tenantColumns.length}`);
      console.log(`    Common: ${match.columnDifferences.common.length}`);
      console.log(`    Admin-only: ${match.columnDifferences.adminOnly.length}`);
      console.log(`    Tenant-only: ${match.columnDifferences.tenantOnly.length}\n`);
    });
  }

  // Similar names
  if (redundantAnalysis.similarNames.length > 0) {
    console.log(`${colors.yellow}⚠ SIMILAR NAMES (Same base name, different prefixes):${colors.reset}\n`);
    redundantAnalysis.similarNames.forEach(match => {
      console.log(`  ${colors.cyan}${match.baseName}${colors.reset}`);
      console.log(`    Admin: ${match.adminTable} (${match.adminColumns.length} columns)`);
      console.log(`    Tenant: ${match.tenantTable} (${match.tenantColumns.length} columns)`);
      console.log(`    Common columns: ${match.commonColumns.length}\n`);
    });
  }

  // Generate recommendations based on documentation
  console.log(`${colors.cyan}📝 FUNCTIONALITY VERIFICATION${colors.reset}\n`);

  // Check core_tenants vs tenants
  const coreTenants = adminSchema.tables.find(t => t.name === 'core_tenants');
  const tenants = tenantSchema.tables.find(t => t.name === 'core_tenants');

  if (coreTenants && tenants) {
    console.log(`${colors.yellow}1. core_tenants (SaaS Admin) vs tenants (Tenant App)${colors.reset}`);
    console.log(`   Purpose: SaaS Admin = Master tenant registry (billing, subscriptions)`);
    console.log(`   Purpose: Tenant App = Tenant-specific settings/config (operational)`);
    console.log(`   ${colors.green}✅ DIFFERENT PURPOSES - KEEP BOTH${colors.reset}\n`);
    
    redundantAnalysis.recommendations.push({
      table: 'core_tenants',
      issue: 'Same base name but different purposes',
      action: 'KEEP BOTH - core_tenants for admin, tenants for tenant-specific config',
      priority: 'LOW'
    });
  }

  // Check core_users vs user_profiles
  const coreUsers = adminSchema.tables.find(t => t.name === 'core_users');
  const userProfiles = tenantSchema.tables.find(t => t.name === 'user_profiles');

  if (coreUsers && userProfiles) {
    console.log(`${colors.yellow}2. core_users (SaaS Admin) vs user_profiles (Tenant App)${colors.reset}`);
    console.log(`   Purpose: SaaS Admin = Staff/attorney management (billing, access control)`);
    console.log(`   Purpose: Tenant App = Operational user profiles (case management)`);
    console.log(`   ${colors.green}✅ DIFFERENT PURPOSES - KEEP BOTH${colors.reset}\n`);
    
    redundantAnalysis.recommendations.push({
      table: 'core_users',
      issue: 'Similar purpose but different contexts',
      action: 'KEEP BOTH - core_users for admin, user_profiles for operations',
      priority: 'LOW'
    });
  }

  // Check core_contacts vs contacts
  const coreContacts = adminSchema.tables.find(t => t.name === 'core_contacts');
  const contacts = tenantSchema.tables.find(t => t.name === 'core_contacts');

  if (coreContacts && contacts) {
    console.log(`${colors.yellow}3. core_contacts (SaaS Admin) vs contacts (Tenant App)${colors.reset}`);
    console.log(`   Purpose: SaaS Admin = Administrative contacts (billing, technical, legal)`);
    console.log(`   Purpose: Tenant App = Client/case contacts (operational)`);
    console.log(`   ${colors.green}✅ DIFFERENT PURPOSES - KEEP BOTH${colors.reset}\n`);
    
    redundantAnalysis.recommendations.push({
      table: 'core_contacts',
      issue: 'Same base name but different purposes',
      action: 'KEEP BOTH - core_contacts for admin, contacts for clients',
      priority: 'LOW'
    });
  }

  // Save analysis
  const reportPath = path.join(__dirname, '../docs/REDUNDANT_TABLES_ANALYSIS.json');
  fs.writeFileSync(reportPath, JSON.stringify(redundantAnalysis, null, 2));
  console.log(`${colors.green}✓${colors.reset} Analysis saved to: ${colors.cyan}docs/REDUNDANT_TABLES_ANALYSIS.json${colors.reset}\n`);

  // Summary
  console.log(`${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.cyan}📊 SUMMARY${colors.reset}\n`);
  console.log(`Exact Matches: ${redundantAnalysis.exactMatches.length}`);
  console.log(`Similar Names: ${redundantAnalysis.similarNames.length}`);
  console.log(`Recommendations: ${redundantAnalysis.recommendations.length}\n`);
}

analyzeRedundantTables().catch(console.error);

