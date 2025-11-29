/**
 * Verify Which Migrations Have Been Executed
 * 
 * Checks which tables from the migrations exist in the database
 */

const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

// Tables that should exist after each migration
const MIGRATION_TABLES = {
  '011_add_tags_to_support_tickets': [
    // This migration only adds columns to support_tickets, doesn't create new tables
    // Verification: Check if support_tickets has 'tags' column instead
  ],
  '012_central_tag_system': [
    'system_tags',
    'tenant_tags'
  ],
  '012_knowledge_base_schema': [
    'support_kb_categories',
    'support_kb_articles',
    'support_kb_article_feedback',
    'support_ai_responses',
    'support_ai_config'
  ],
  '013_kb_vector_search_function': [
    // Function, not a table - check separately
  ],
  '013_crm_timesheet_tables': [
    'system_timesheet_entries'
  ],
  '014_crm_sync_logs': [
    'integration_crm_sync_logs'
  ],
  '014_multi_llm_module_config': [
    'support_escalation_rules',
    'support_escalation_history',
    'support_conversation_participants'
  ],
  '015_calendar_tables': [
    'tenant_calendar_connections',
    'tenant_calendar_assignments'
  ],
  '015_realtime_websocket_schema': [
    'support_websocket_connections',
    'support_typing_indicators',
    'support_read_receipts',
    'system_user_presence',
    'support_team_channels',
    'support_channel_members',
    'support_channel_messages',
    'support_channel_files'
  ],
  '016_create_leads_table': [
    'sales_leads'
  ],
  '017_create_tenant_notifications_table': [
    'tenant_notifications'
  ]
}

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
    console.error(`Error checking table ${tableName}:`, error.message)
    return false
  }
}

async function checkFunctionExists(client, functionName) {
  try {
    const result = await client.query(`
      SELECT EXISTS (
        SELECT FROM pg_proc 
        WHERE proname = $1
      );
    `, [functionName])
    return result.rows[0].exists
  } catch (error) {
    return false
  }
}

async function verifyMigrations() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL

  if (!dbUrl) {
    console.log('❌ No database connection string found in .env.local')
    console.log('   Set ADMIN_DATABASE_URL or DATABASE_URL')
    return
  }

  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')
    console.log('🔍 Checking which migrations have been executed...\n')

    const results = {}

    for (const [migration, tables] of Object.entries(MIGRATION_TABLES)) {
      const migrationResults = {
        tables: {},
        allTablesExist: true,
      }

      // Check each table
      for (const table of tables) {
        const exists = await checkTableExists(client, table)
        migrationResults.tables[table] = exists
        if (!exists) {
          migrationResults.allTablesExist = false
        }
      }

      // Special check for migration 011 (checks column instead of table)
      if (migration === '011_add_tags_to_support_tickets') {
        const columnResult = await client.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_name = 'support_tickets' 
            AND column_name = 'tags'
          )
        `)
        migrationResults.allTablesExist = columnResult.rows[0].exists
        migrationResults.tables['support_tickets.tags column'] = columnResult.rows[0].exists
      }

      // Special check for function migration
      if (migration === '013_kb_vector_search_function') {
        const functionExists = await checkFunctionExists(client, 'match_kb_articles')
        migrationResults.functionExists = functionExists
        migrationResults.allTablesExist = functionExists
      }

      results[migration] = migrationResults
    }

    // Print results
    console.log('📊 Migration Execution Status:\n')
    console.log('='.repeat(80))

    for (const [migration, result] of Object.entries(results)) {
      const status = result.allTablesExist ? '✅ EXECUTED' : '❌ NOT EXECUTED'
      console.log(`\n${status} - ${migration}`)
      
      if (!result.allTablesExist) {
        console.log('   Missing:')
        for (const [table, exists] of Object.entries(result.tables)) {
          if (!exists) {
            console.log(`     ❌ ${table}`)
          } else {
            console.log(`     ✅ ${table}`)
          }
        }
        if (result.functionExists === false) {
          console.log('     ❌ match_kb_articles function')
        }
      } else {
        console.log('   All tables/functions exist ✅')
      }
    }

    // Summary
    console.log('\n' + '='.repeat(80))
    const executed = Object.values(results).filter(r => r.allTablesExist).length
    const total = Object.keys(results).length
    console.log(`\n📈 Summary: ${executed}/${total} migrations executed`)
    
    if (executed === total) {
      console.log('✅ All migrations have been executed!')
    } else {
      console.log(`⚠️  ${total - executed} migration(s) still need to be run`)
      console.log('\nRun the missing migrations in Supabase SQL Editor')
    }

  } catch (error) {
    console.error('❌ Error:', error.message)
  } finally {
    await client.end()
  }
}

verifyMigrations().catch(console.error)

