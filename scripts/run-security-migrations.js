/**
 * Run Security Migrations (040 & 041)
 * 
 * Executes the security remediation and immediate response rules migrations
 * and verifies tables were created successfully
 */

const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: '.env.local' })

const SUPABASE_URL = process.env.ADMIN_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.ADMIN_SUPABASE_SERVICE_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing required environment variables:')
  console.error('   ADMIN_SUPABASE_URL:', SUPABASE_URL ? '✅' : '❌')
  console.error('   ADMIN_SUPABASE_SERVICE_KEY:', SUPABASE_SERVICE_KEY ? '✅' : '❌')
  console.error('\nPlease set these in .env.local')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function runMigration(migrationFile, migrationNumber) {
  console.log(`\n📄 Running Migration ${migrationNumber}: ${migrationFile}`)
  console.log('─'.repeat(60))

  try {
    // Read migration file
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', migrationFile)
    if (!fs.existsSync(migrationPath)) {
      throw new Error(`Migration file not found: ${migrationPath}`)
    }

    const sql = fs.readFileSync(migrationPath, 'utf8')

    // Execute migration using Supabase REST API (rpc)
    // Note: Supabase JS client doesn't support raw SQL execution
    // We'll use the REST API directly
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`
      },
      body: JSON.stringify({ sql })
    })

    if (!response.ok) {
      // Try alternative: Use PostgREST or direct database connection
      console.log('⚠️  REST API method not available, trying alternative...')
      
      // Alternative: Use pg library if available
      const { Client } = require('pg')
      const databaseUrl = process.env.ADMIN_DATABASE_URL
      
      if (!databaseUrl) {
        throw new Error('ADMIN_DATABASE_URL not set. Cannot execute migration directly.')
      }

      const client = new Client({
        connectionString: databaseUrl
      })

      await client.connect()
      console.log('✅ Connected to database')
      
      try {
        await client.query(sql)
        console.log(`✅ Migration ${migrationNumber} executed successfully`)
      } finally {
        await client.end()
      }
    } else {
      console.log(`✅ Migration ${migrationNumber} executed successfully`)
    }
  } catch (error) {
    console.error(`❌ Error executing migration ${migrationNumber}:`, error.message)
    throw error
  }
}

async function verifyTables() {
  console.log('\n🔍 Verifying tables were created...')
  console.log('─'.repeat(60))

  const expectedTables = [
    // Migration 040
    'security_llm_remediation_rules',
    'security_llm_remediation_actions',
    'security_llm_blocked_ips',
    'security_llm_blocked_users',
    'security_llm_blocked_tenants',
    'security_llm_quarantined_users',
    // Migration 041
    'security_llm_immediate_response_rules'
  ]

  const { data, error } = await supabase
    .from('information_schema.tables')
    .select('table_name')
    .eq('table_schema', 'public')
    .in('table_name', expectedTables)

  if (error) {
    // Alternative verification using raw query
    console.log('⚠️  Using alternative verification method...')
    
    const { Client } = require('pg')
    const databaseUrl = process.env.ADMIN_DATABASE_URL
    
    if (!databaseUrl) {
      console.error('❌ Cannot verify - ADMIN_DATABASE_URL not set')
      return false
    }

    const client = new Client({
      connectionString: databaseUrl
    })

    try {
      await client.connect()
      const result = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_name LIKE 'security_llm_%'
        ORDER BY table_name;
      `)

      const foundTables = result.rows.map(r => r.table_name)
      const missingTables = expectedTables.filter(t => !foundTables.includes(t))

      if (missingTables.length === 0) {
        console.log('✅ All tables created successfully:')
        foundTables.forEach(table => {
          console.log(`   ✓ ${table}`)
        })
        return true
      } else {
        console.error('❌ Missing tables:')
        missingTables.forEach(table => {
          console.error(`   ✗ ${table}`)
        })
        return false
      }
    } finally {
      await client.end()
    }
  } else {
    const foundTables = (data || []).map(r => r.table_name)
    const missingTables = expectedTables.filter(t => !foundTables.includes(t))

    if (missingTables.length === 0) {
      console.log('✅ All tables created successfully:')
      foundTables.forEach(table => {
        console.log(`   ✓ ${table}`)
      })
      return true
    } else {
      console.error('❌ Missing tables:')
      missingTables.forEach(table => {
        console.error(`   ✗ ${table}`)
      })
      return false
    }
  }
}

async function main() {
  console.log('🚀 Security Migrations Runner')
  console.log('═'.repeat(60))
  console.log('This script will:')
  console.log('  1. Execute migration 040 (remediation tables)')
  console.log('  2. Execute migration 041 (immediate response rules)')
  console.log('  3. Verify all tables were created')
  console.log('═'.repeat(60))

  try {
    // Run migrations
    await runMigration('040_security_remediation_tables.sql', '040')
    await runMigration('041_immediate_response_rules.sql', '041')

    // Verify tables
    const verified = await verifyTables()

    if (verified) {
      console.log('\n✅ SUCCESS: All migrations executed and verified!')
      console.log('═'.repeat(60))
      console.log('\n📊 Summary:')
      console.log('  • Migration 040: ✅ Executed (6 tables)')
      console.log('  • Migration 041: ✅ Executed (1 table)')
      console.log('  • Total tables created: 7')
      console.log('  • All tables verified: ✅')
      process.exit(0)
    } else {
      console.error('\n❌ FAILED: Some tables are missing!')
      console.error('Please check the migration execution logs above.')
      process.exit(1)
    }
  } catch (error) {
    console.error('\n❌ ERROR:', error.message)
    console.error('\n💡 Alternative: Run migrations manually via Supabase Dashboard:')
    console.error('  1. Go to Supabase Dashboard → SQL Editor')
    console.error('  2. Copy contents of supabase/migrations/040_security_remediation_tables.sql')
    console.error('  3. Paste and execute')
    console.error('  4. Repeat for 041_immediate_response_rules.sql')
    process.exit(1)
  }
}

main()

