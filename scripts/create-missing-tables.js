#!/usr/bin/env node

/**
 * Create Missing Tables Based on Improved Schema
 * 
 * Creates the 7 missing tables identified in the analysis:
 * 1. core_addresses
 * 2. core_bar_associations
 * 3. pricing_plan_features
 * 4. pricing_subscription_history
 * 5. billing_invoice_line_items
 * 6. system_admin_users
 * 7. system_health_checks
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

async function createMissingTables() {
  console.log(`\n${colors.cyan}🔧 Creating Missing Tables...${colors.reset}\n`);

  // Get database connection
  let dbUrl = process.env.ADMIN_DATABASE_URL;
  
  if (!dbUrl && process.env.MARKETING_DATABASE_URL) {
    const marketingUrl = process.env.MARKETING_DATABASE_URL;
    if (marketingUrl.includes('jahhqcypxjkxwrfzpyxd')) {
      dbUrl = marketingUrl;
    }
  }
  
  if (!dbUrl) {
    const adminProjectId = 'jahhqcypxjkxwrfzpyxd';
    const dbPassword = process.env.Database_Password || 'Intakely%40786';
    dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${adminProjectId}.supabase.co:5432/postgres`;
  }

  const config = parseSupabaseUrl(dbUrl);
  const client = new Client({ ...config, ssl: { rejectUnauthorized: false } });
  
  try {
    await client.connect();
    console.log(`${colors.green}✓${colors.reset} Connected to database\n`);

    // Read the improved schema file
    const schemaPath = path.join(__dirname, '../supabase/migrations/004_saas_admin_schema_improved.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

    // Extract CREATE TABLE statements for missing tables
    const missingTables = [
      'tenant_addresses',
      'tenant_bar_associations',
      'subscription_plan_features',
      'subscription_history',
      'billing_invoice_line_items',
      'system_admin_users',
      'system_health_checks'
    ];

    console.log(`${colors.yellow}Missing Tables to Create:${colors.reset}`);
    missingTables.forEach(table => console.log(`  - ${table}`));
    console.log('');

    // Check which tables already exist
    const existingTables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        AND table_name = ANY($1)
    `, [missingTables]);

    const existingTableNames = existingTables.rows.map(r => r.table_name);
    const tablesToCreate = missingTables.filter(t => !existingTableNames.includes(t));

    if (tablesToCreate.length === 0) {
      console.log(`${colors.green}✓${colors.reset} All tables already exist!\n`);
      await client.end();
      return;
    }

    console.log(`${colors.cyan}Tables to Create: ${tablesToCreate.length}${colors.reset}\n`);

    // Extract and execute CREATE TABLE statements for each missing table
    for (const tableName of tablesToCreate) {
      console.log(`${colors.cyan}Creating ${tableName}...${colors.reset}`);
      
      // Find the CREATE TABLE statement in the schema file
      const tableRegex = new RegExp(
        `CREATE TABLE ${tableName.replace(/_/g, '\\_')}[\\s\\S]*?;`,
        'i'
      );
      const match = schemaSQL.match(tableRegex);
      
      if (match) {
        try {
          await client.query(match[0]);
          console.log(`${colors.green}✓${colors.reset} ${tableName} created\n`);
        } catch (error) {
          console.log(`${colors.red}✗${colors.reset} Error creating ${tableName}: ${error.message}\n`);
        }
      } else {
        console.log(`${colors.yellow}⚠${colors.reset} CREATE TABLE statement not found for ${tableName}\n`);
      }
    }

    // Also create indexes and constraints from the schema
    console.log(`${colors.cyan}Creating indexes and constraints...${colors.reset}\n`);
    
    // Extract CREATE INDEX statements for the new tables
    const indexRegex = /CREATE (?:UNIQUE )?INDEX[^;]+;/gi;
    const indexes = schemaSQL.match(indexRegex) || [];
    
    for (const indexSQL of indexes) {
      // Only create indexes for tables we just created
      if (tablesToCreate.some(table => indexSQL.includes(table))) {
        try {
          await client.query(indexSQL);
        } catch (error) {
          // Index might already exist or table might not exist yet
          if (!error.message.includes('already exists')) {
            console.log(`${colors.yellow}⚠${colors.reset} Index creation: ${error.message}\n`);
          }
        }
      }
    }

    await client.end();
    console.log(`${colors.green}✅ Missing tables creation complete!${colors.reset}\n`);

  } catch (error) {
    console.error(`\n${colors.red}✗${colors.reset} Error: ${error.message}\n`);
    await client.end();
    process.exit(1);
  }
}

createMissingTables();

