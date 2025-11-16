#!/usr/bin/env node

/**
 * Detailed Field-by-Field Comparison
 * Compares existing table structures with proposed schema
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

// Key tables to compare
const COMPARISON_TABLES = [
  { existing: 'core_tenants', proposed: 'tenant_accounts' },
  { existing: 'core_users', proposed: 'tenant_users' },
  { existing: 'core_contacts', proposed: 'tenant_contacts' },
  { existing: 'pricing_tiers', proposed: 'subscription_plans' },
  { existing: 'pricing_subscriptions', proposed: 'subscription_tenants' },
  { existing: 'billing_invoices', proposed: 'billing_invoices' },
  { existing: 'billing_transactions', proposed: 'billing_payments' },
  { existing: 'config_feature_flags', proposed: 'system_feature_flags' },
  { existing: 'audit_log', proposed: 'system_audit_log' }
];

async function detailedComparison() {
  console.log(`\n${colors.cyan}🔍 Detailed Field-by-Field Comparison${colors.reset}\n`);

  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.MARKETING_DATABASE_URL;
  if (!dbUrl) throw new Error('No database URL');

  const config = parseSupabaseUrl(dbUrl);
  const client = new Client({ ...config, ssl: { rejectUnauthorized: false } });
  await client.connect();

  const comparison = {};

  for (const { existing, proposed } of COMPARISON_TABLES) {
    try {
      const result = await client.query(`
        SELECT 
          column_name, data_type, is_nullable, column_default,
          character_maximum_length, numeric_precision, numeric_scale
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY ordinal_position
      `, [existing]);

      comparison[existing] = {
        proposedTable: proposed,
        existingColumns: result.rows.map(c => ({
          name: c.column_name,
          type: c.data_type,
          nullable: c.is_nullable === 'YES',
          default: c.column_default
        })),
        columnCount: result.rows.length
      };

      console.log(`${colors.yellow}${existing}${colors.reset} → ${colors.cyan}${proposed}${colors.reset}`);
      console.log(`  ${result.rows.length} columns found\n`);

    } catch (error) {
      console.log(`${colors.red}✗${colors.reset} ${existing} - ${error.message}\n`);
    }
  }

  // Save detailed comparison
  const reportPath = path.join(__dirname, '../docs/DETAILED_FIELD_COMPARISON.json');
  fs.writeFileSync(reportPath, JSON.stringify(comparison, null, 2));
  console.log(`${colors.green}✓${colors.reset} Detailed comparison saved\n`);

  await client.end();
  return comparison;
}

detailedComparison().catch(console.error);

