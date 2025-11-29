const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkAdditionalMissingTables() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // List of tables mentioned in older docs that should exist
    const expectedTables = [
      // From SCHEMA_COMPARISON_ANALYSIS.md
      'tenant_addresses',
      'tenant_bar_associations',
      'subscription_plan_features',
      'subscription_history',
      'usage_metrics',
      'system_notifications',
      
      // From Phase 2 doc and other sources
      'tenant_user_roles',
      'tenant_user_permissions',
      'system_report_templates',
      'system_report_runs',
      'tenant_fsm_config',
      'tenant_api_keys',
      'core_contact_tags',
      'config_custom_field_values',
      
      // Junction/relationship tables
      'subscription_plan_features', // Plan features junction
      'system_role_permissions', // Junction for roles and permissions
      'team_members', // Junction for organization teams
      'support_team_members', // Junction for support teams
      
      // Analytics/Reporting
      'analytics_reports',
      'analytics_report_schedules',
      
      // Integration tracking
      'integration_sync_logs',
      'integration_webhook_events',
    ]
    
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = ANY($1)
      ORDER BY table_name
    `, [expectedTables])
    
    const existingTables = result.rows.map(row => row.table_name)
    const missingTables = expectedTables.filter(t => !existingTables.includes(t))
    
    console.log('✅ Existing tables:', existingTables.join(', ') || '(none)')
    console.log('\n❌ Missing tables:', missingTables.join(', ') || '(none)')
    console.log(`\n📊 Summary: ${existingTables.length}/${expectedTables.length} tables exist`)
    
    // Also check for tables with similar patterns
    const patternResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND (
        table_name LIKE 'subscription_%' OR
        table_name LIKE 'tenant_%' OR
        table_name LIKE 'usage_%' OR
        table_name LIKE 'report_%' OR
        table_name LIKE 'contact_%' OR
        table_name LIKE 'custom_field_%' OR
        table_name LIKE 'analytics_%' OR
        table_name LIKE 'integration_%'
      )
      ORDER BY table_name
    `)
    
    console.log('\n📋 Related tables found:')
    patternResult.rows.forEach(row => {
      console.log(`  - ${row.table_name}`)
    })
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

checkAdditionalMissingTables()

