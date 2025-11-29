/**
 * Identify Actually Missing Tables
 * 
 * Filters out duplicates and old migrations, identifies tables that should exist
 */

const fs = require('fs')
const path = require('path')
const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})

// Migrations to ignore (old/replaced migrations)
const IGNORE_MIGRATIONS = [
  '003_saas_admin_schema.sql',
  '004_saas_admin_schema_improved.sql',
  '005_fix_redundant_tenants_table.sql',
  '010_tenant_app_schema_standardized.sql',
  '010_tenant_app_schema_standardized_SAFE.sql'
]

// Table name mappings (old name → new name)
const TABLE_MAPPINGS = {
  'tenant_accounts': 'core_tenants',
  'subscription_plans': 'pricing_tiers',
  'subscription_tenants': 'pricing_subscriptions',
  'billing_payments': 'billing_transactions',
  'usage_metrics': 'billing_usage_events',
  'core_contacts': 'core_contacts',
  'core_addresses': 'core_addresses',
  'core_user_roles': 'core_user_roles',
  'audit_logs': 'system_audit_log',
  'system_feature_flags': 'config_feature_flags'
}

async function identifyActuallyMissingTables() {
  await client.connect()
  
  try {
    // Get all existing tables
    const { rows: existingTables } = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        AND table_name NOT LIKE 'pg_%'
        AND table_name NOT LIKE '_prisma%'
    `)
    
    const existingTableNames = new Set(existingTables.map(t => t.table_name))
    
    // Read migration files (excluding ignored ones)
    const migrationsDir = path.join(__dirname, '..', 'supabase', 'migrations')
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql') && !IGNORE_MIGRATIONS.includes(f))
      .sort()
    
    const actuallyMissing = []
    const skipped = []
    
    console.log('\n🔍 Scanning recent migration files (excluding old migrations)...\n')
    
    for (const file of migrationFiles) {
      const filePath = path.join(migrationsDir, file)
      const content = fs.readFileSync(filePath, 'utf8')
      
      // Extract table names from CREATE TABLE statements
      const createTableRegex = /CREATE TABLE (?:IF NOT EXISTS )?([a-z_]+)/gi
      let match
      
      while ((match = createTableRegex.exec(content)) !== null) {
        const tableName = match[1].toLowerCase()
        
        // Check if table exists
        if (!existingTableNames.has(tableName)) {
          // Check if it's a renamed table
          const mappedName = Object.entries(TABLE_MAPPINGS).find(([old]) => old === tableName)?.[1]
          
          if (mappedName && existingTableNames.has(mappedName)) {
            skipped.push({ table: tableName, reason: `Renamed to ${mappedName}`, migration: file })
          } else {
            actuallyMissing.push({ table: tableName, migration: file })
          }
        }
      }
    }
    
    console.log(`📊 Scanned ${migrationFiles.length} recent migration files`)
    console.log(`📊 Found ${existingTableNames.size} existing tables\n`)
    
    if (actuallyMissing.length > 0) {
      console.log(`❌ Actually Missing Tables (${actuallyMissing.length}):\n`)
      actuallyMissing.forEach(({ table, migration }) => {
        console.log(`   - ${table.padEnd(50)} (from ${migration})`)
      })
    } else {
      console.log('✅ All tables from recent migrations exist!')
    }
    
    if (skipped.length > 0) {
      console.log(`\n⏭️  Skipped (renamed tables) (${skipped.length}):\n`)
      skipped.forEach(({ table, reason }) => {
        console.log(`   - ${table.padEnd(50)} (${reason})`)
      })
    }
    
    return { actuallyMissing, skipped }
  } finally {
    await client.end()
  }
}

identifyActuallyMissingTables()
  .then(({ actuallyMissing }) => {
    if (actuallyMissing.length > 0) {
      console.log(`\n⚠️  Found ${actuallyMissing.length} actually missing tables`)
      process.exit(1)
    } else {
      process.exit(0)
    }
  })
  .catch(error => {
    console.error('Error:', error.message)
    process.exit(1)
  })

