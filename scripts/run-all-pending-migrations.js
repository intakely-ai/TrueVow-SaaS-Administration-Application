/**
 * Run All Pending Migrations
 * 
 * Analyzes all migration files, checks dependencies, and executes
 * all pending migrations in the correct order, following prefix taxonomy
 */

const { Client } = require('pg')
const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: '.env.local' })

const MIGRATIONS_DIR = path.join(__dirname, '..', 'supabase', 'migrations')

// Get all migration files and sort them
function getAllMigrations() {
  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort()
  
  // Exclude analysis/documentation migrations
  const exclude = [
    '009_marketing_database_analysis.sql',
    '020_standardize_table_names.sql', // This is a documentation file
  ]
  
  return files.filter(f => !exclude.includes(f))
}

// Migration execution order (with dependencies)
// This will be populated with all migrations
const MIGRATION_ORDER = getAllMigrations()

async function checkTableExists(client, tableName) {
  try {
    const result = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = $1
      );
    `, [tableName])
    return result.rows[0].exists
  } catch (error) {
    return false
  }
}

async function getExistingTables(client) {
  try {
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `)
    return result.rows.map(r => r.table_name)
  } catch (error) {
    console.error('Error getting existing tables:', error.message)
    return []
  }
}

async function extractTablesFromMigration(sql) {
  const tables = []
  const createTableRegex = /CREATE TABLE (?:IF NOT EXISTS )?([a-z_]+)/gi
  let match
  
  while ((match = createTableRegex.exec(sql)) !== null) {
    tables.push(match[1])
  }
  
  return tables
}

async function runMigration(client, migrationFile) {
  console.log(`\n📄 Running: ${migrationFile}`)
  console.log('─'.repeat(60))
  
  try {
    const migrationPath = path.join(MIGRATIONS_DIR, migrationFile)
    if (!fs.existsSync(migrationPath)) {
      console.log(`⚠️  File not found: ${migrationFile}`)
      return { success: false, error: 'File not found' }
    }

    const sql = fs.readFileSync(migrationPath, 'utf8')
    
    // Extract expected tables
    const expectedTables = await extractTablesFromMigration(sql)
    
    // Check if all tables already exist
    if (expectedTables.length > 0) {
      const allExist = await Promise.all(
        expectedTables.map(table => checkTableExists(client, table))
      )
      
      if (allExist.every(exists => exists)) {
        console.log(`✅ All tables already exist, skipping: ${expectedTables.join(', ')}`)
        return { success: true, skipped: true }
      }
    }
    
    // Execute migration
    await client.query(sql)
    
    // Verify tables were created
    if (expectedTables.length > 0) {
      const created = []
      const missing = []
      
      for (const table of expectedTables) {
        const exists = await checkTableExists(client, table)
        if (exists) {
          created.push(table)
        } else {
          missing.push(table)
        }
      }
      
      if (created.length > 0) {
        console.log(`✅ Created tables: ${created.join(', ')}`)
      }
      
      if (missing.length > 0) {
        console.log(`⚠️  Tables not found after migration: ${missing.join(', ')}`)
      }
    } else {
      console.log(`✅ Migration executed (no tables to verify)`)
    }
    
    return { success: true, tables: expectedTables }
  } catch (error) {
    console.error(`❌ Error: ${error.message}`)
    
    // Check if it's a dependency error
    if (error.message.includes('does not exist') || error.message.includes('relation')) {
      console.error(`   This might be a dependency issue. Check if required tables exist.`)
    }
    
    return { success: false, error: error.message }
  }
}

async function verifyPrefixTaxonomy(client) {
  console.log('\n🔍 Verifying Table Prefix Taxonomy...')
  console.log('─'.repeat(60))
  
  const existingTables = await getExistingTables(client)
  const prefixRules = {
    'security_llm_': 'Security & Guardrails',
    'core_': 'Core entities',
    'support_': 'Support tables',
    'pricing_': 'Pricing tables',
    'billing_': 'Billing tables',
    'system_': 'System tables',
    'integration_': 'Integration tables',
    'analytics_': 'Analytics tables',
    'tenant_': 'Tenant tables',
    'sales_': 'Sales tables',
    'config_': 'Config tables'
  }
  
  const violations = []
  const validTables = []
  
  for (const table of existingTables) {
    let hasPrefix = false
    for (const prefix in prefixRules) {
      if (table.startsWith(prefix)) {
        hasPrefix = true
        validTables.push({ table, prefix, category: prefixRules[prefix] })
        break
      }
    }
    
    if (!hasPrefix) {
      violations.push(table)
    }
  }
  
  if (violations.length > 0) {
    console.log(`⚠️  Prefix violations found (${violations.length}):`)
    violations.forEach(table => {
      console.log(`   ✗ ${table}`)
    })
  } else {
    console.log(`✅ All tables follow prefix taxonomy`)
  }
  
  console.log(`\n📊 Summary:`)
  console.log(`   Total tables: ${existingTables.length}`)
  console.log(`   Valid prefixes: ${validTables.length}`)
  console.log(`   Violations: ${violations.length}`)
  
  return { violations, validTables }
}

async function main() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  
  if (!dbUrl) {
    console.error('❌ ADMIN_DATABASE_URL not set in .env.local')
    process.exit(1)
  }

  const client = new Client({
    connectionString: dbUrl
  })

  try {
    await client.connect()
    console.log('✅ Connected to database')
    
    // Get existing tables
    const existingTables = await getExistingTables(client)
    console.log(`\n📊 Found ${existingTables.length} existing tables`)
    
    // Run migrations
    console.log('\n🚀 Running Pending Migrations')
    console.log('═'.repeat(60))
    
    const results = {
      success: [],
      failed: [],
      skipped: []
    }
    
    for (const migrationFile of MIGRATION_ORDER) {
      const result = await runMigration(client, migrationFile)
      
      if (result.success) {
        if (result.skipped) {
          results.skipped.push(migrationFile)
        } else {
          results.success.push(migrationFile)
        }
      } else {
        results.failed.push({ file: migrationFile, error: result.error })
      }
    }
    
    // Verify prefix taxonomy
    const taxonomy = await verifyPrefixTaxonomy(client)
    
    // Summary
    console.log('\n📋 Execution Summary')
    console.log('═'.repeat(60))
    console.log(`✅ Successful: ${results.success.length}`)
    console.log(`⏭️  Skipped: ${results.skipped.length}`)
    console.log(`❌ Failed: ${results.failed.length}`)
    
    if (results.failed.length > 0) {
      console.log('\n❌ Failed Migrations:')
      results.failed.forEach(({ file, error }) => {
        console.log(`   ${file}`)
        console.log(`   Error: ${error}`)
      })
    }
    
    if (taxonomy.violations.length > 0) {
      console.log('\n⚠️  Prefix Taxonomy Violations:')
      taxonomy.violations.forEach(table => {
        console.log(`   ${table}`)
      })
    }
    
    console.log('\n✅ Migration execution complete!')
    
  } catch (error) {
    console.error('❌ Fatal error:', error.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

main()

