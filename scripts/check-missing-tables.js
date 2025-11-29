const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkMissingTables() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // List of tables mentioned in docs that should exist
    const expectedTables = [
      // Marketing
      'marketing_campaigns',
      'marketing_email_campaigns',
      'marketing_sms_campaigns',
      'marketing_whatsapp_campaigns',
      'marketing_blog_posts',
      'marketing_videos',
      'system_marketing_integrations',
      
      // Sales/Leads
      'sales_partners',
      'affiliates',
      'sales_territories',
      
      // Customer Success
      'tenant_customer_success_metrics',
      
      // Billing
      'billing_discounts',
      'billing_disputes',
      
      // Calendar
      'tenant_calendar_sync_settings',
      
      // Support/Workflow
      'support_teams',
      'support_auto_assignment_rules',
      'support_sla_tracking',
      'support_workflow_rules',
      
      // System/Admin
      'system_organization_teams',
      'system_admin_roles',
      'system_admin_permissions',
      
      // Other
      'system_communications_log',
      'system_tasks',
      'config_custom_fields',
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
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

checkMissingTables()

