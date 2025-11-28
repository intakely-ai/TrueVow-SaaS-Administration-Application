/**
 * Run All Pending Migrations
 * 
 * This script reads all migration files and provides instructions
 * or can execute them if database connection is available.
 */

const fs = require('fs')
const path = require('path')
const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

const MIGRATIONS_DIR = path.join(__dirname, '..', 'supabase', 'migrations')

// Migration execution order
const MIGRATION_ORDER = [
  '011_add_tags_to_support_tickets.sql',
  '012_central_tag_system.sql',
  '012_knowledge_base_schema.sql',
  '013_kb_vector_search_function.sql',
  '013_crm_timesheet_tables.sql',
  '014_crm_sync_logs.sql',
  '014_multi_llm_module_config.sql',
  '015_calendar_tables.sql',
  '015_realtime_websocket_schema.sql',
  '016_create_leads_table.sql',
  '017_create_tenant_notifications_table.sql',
]

async function listMigrations() {
  console.log('\n📋 Pending Migrations to Execute:\n')
  
  MIGRATION_ORDER.forEach((file, index) => {
    const filePath = path.join(MIGRATIONS_DIR, file)
    const exists = fs.existsSync(filePath)
    const status = exists ? '✅' : '❌'
    
    console.log(`${index + 1}. ${status} ${file}`)
    if (exists) {
      const stats = fs.statSync(filePath)
      console.log(`   Size: ${(stats.size / 1024).toFixed(2)} KB`)
      console.log(`   Modified: ${stats.mtime.toLocaleString()}`)
    }
    console.log()
  })
}

async function checkDatabaseConnection() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  
  if (!dbUrl) {
    console.log('❌ No database connection string found in .env.local')
    console.log('   Set ADMIN_DATABASE_URL or DATABASE_URL')
    return null
  }

  try {
    const client = new Client({
      connectionString: dbUrl,
      ssl: { rejectUnauthorized: false },
    })
    
    await client.connect()
    console.log('✅ Database connection successful')
    await client.end()
    return dbUrl
  } catch (error) {
    console.log('❌ Database connection failed:', error.message)
    return null
  }
}

async function executeMigrations() {
  const dbUrl = await checkDatabaseConnection()
  
  if (!dbUrl) {
    console.log('\n⚠️  Cannot execute migrations automatically.')
    console.log('   Please run them manually in Supabase SQL Editor:')
    console.log('   1. Go to: https://supabase.com/dashboard')
    console.log('   2. Select: TrueVow-Saas-Admin')
    console.log('   3. Open: SQL Editor')
    console.log('   4. Copy each migration file and run it\n')
    return
  }

  console.log('\n🚀 Executing migrations...\n')

  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    for (const file of MIGRATION_ORDER) {
      const filePath = path.join(MIGRATIONS_DIR, file)
      
      if (!fs.existsSync(filePath)) {
        console.log(`⏭️  Skipping ${file} (file not found)`)
        continue
      }

      console.log(`📄 Running: ${file}...`)
      
      try {
        const sql = fs.readFileSync(filePath, 'utf8')
        await client.query(sql)
        console.log(`✅ Success: ${file}\n`)
      } catch (error) {
        console.error(`❌ Error in ${file}:`, error.message)
        console.error('   Continuing with next migration...\n')
      }
    }

    console.log('✅ All migrations completed!')
  } catch (error) {
    console.error('❌ Fatal error:', error.message)
  } finally {
    await client.end()
  }
}

async function main() {
  const args = process.argv.slice(2)
  const command = args[0] || 'list'

  if (command === 'list') {
    await listMigrations()
  } else if (command === 'run') {
    await executeMigrations()
  } else {
    console.log('Usage:')
    console.log('  node scripts/run-all-migrations.js list  - List pending migrations')
    console.log('  node scripts/run-all-migrations.js run   - Execute all migrations')
  }
}

main().catch(console.error)

