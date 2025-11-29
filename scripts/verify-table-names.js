const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function verifyTableNames() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // Check for tables that might exist with different names
    const checks = [
      { name: 'tenant_addresses', alternatives: ['core_addresses'] },
      { name: 'tenant_bar_associations', alternatives: ['core_bar_associations'] },
      { name: 'subscription_plan_features', alternatives: ['pricing_plan_features'] },
      { name: 'subscription_history', alternatives: ['pricing_subscription_history'] },
      { name: 'usage_metrics', alternatives: ['billing_usage_events', 'billing_usage_events'] },
      { name: 'system_notifications', alternatives: ['notifications', 'support_notifications', 'tenant_notifications'] },
    ]
    
    console.log('Checking table name variations:\n')
    
    for (const check of checks) {
      const result = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = ANY($1)
        ORDER BY table_name
      `, [[check.name, ...check.alternatives]])
      
      if (result.rows.length > 0) {
        console.log(`✅ ${check.name}: EXISTS as ${result.rows.map(r => r.table_name).join(' or ')}`)
      } else {
        console.log(`❌ ${check.name}: MISSING (and alternatives: ${check.alternatives.join(', ')})`)
      }
    }
    
    // Check truly missing tables
    const trulyMissing = [
      'tenant_user_roles',
      'tenant_user_permissions',
      'system_report_templates',
      'system_report_runs',
      'tenant_fsm_config',
      'tenant_api_keys',
      'core_contact_tags',
      'config_custom_field_values',
      'system_role_permissions',
      'support_team_members',
      'analytics_reports',
      'analytics_report_schedules',
      'integration_sync_logs',
      'integration_webhook_events',
    ]
    
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = ANY($1)
      ORDER BY table_name
    `, [trulyMissing])
    
    const existing = result.rows.map(row => row.table_name)
    const missing = trulyMissing.filter(t => !existing.includes(t))
    
    console.log('\n📋 Truly Missing Tables:')
    missing.forEach(t => console.log(`  ❌ ${t}`))
    console.log(`\n📊 Summary: ${missing.length} truly missing tables`)
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

verifyTableNames()

