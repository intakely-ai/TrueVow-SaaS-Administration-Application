const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkPhase2Tables() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // Tables mentioned in Phase 2 documentation that should exist
    const phase2Tables = [
      // Marketing
      'marketing_campaigns',
      'marketing_email_campaigns',
      'marketing_sms_campaigns',
      
      // Partners
      'sales_partners',
      'affiliates',
      'sales_territories',
      
      // Customer Success
      'tenant_customer_success_metrics',
      
      // Calendar (already checked in migration 015)
      'tenant_calendar_assignments',
      'tenant_calendar_connections',
      'tenant_calendar_sync_settings',
      'appointments',
      'system_staff_availability',
      
      // Billing
      'billing_discounts',
      'billing_disputes',
      
      // Communications
      'system_communications_log',
      
      // Tasks & Notifications
      'system_tasks',
      'notifications', // Should be system_notifications
      
      // Tags & Custom Fields
      'tags',
      'config_custom_fields',
      
      // Organization
      'system_organization_teams',
      
      // System Admin
      'system_admin_roles',
      'system_admin_permissions',
    ]
    
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = ANY($1)
      ORDER BY table_name
    `, [phase2Tables])
    
    const existing = result.rows.map(row => row.table_name)
    const missing = phase2Tables.filter(t => !existing.includes(t))
    
    console.log('📋 Phase 2 Documentation Tables:\n')
    console.log(`✅ Existing: ${existing.length}/${phase2Tables.length}`)
    console.log(`❌ Missing: ${missing.length}\n`)
    
    if (existing.length > 0) {
      console.log('Existing tables:')
      existing.forEach(t => console.log(`  ✅ ${t}`))
      console.log('')
    }
    
    if (missing.length > 0) {
      console.log('Missing tables:')
      missing.forEach(t => {
        // Suggest proper naming
        let suggestion = t
        if (t === 'notifications') {
          suggestion = 'system_notifications'
        } else if (t.startsWith('marketing_')) {
          // Already has prefix
        } else if (t === 'sales_partners' || t === 'affiliates' || t === 'sales_territories') {
          suggestion = `referral_${t}` // Check if referral_* prefix is used
        } else if (t === 'system_tasks') {
          suggestion = 'support_tasks' // Or system_tasks
        } else if (t === 'tags') {
          suggestion = 'system_tags' // Or support_tags
        } else if (t === 'config_custom_fields') {
          // Already correct
        } else if (t === 'system_organization_teams') {
          suggestion = 'system_teams' // Or tenant_teams
        }
        
        if (suggestion !== t) {
          console.log(`  ❌ ${t} → Should be: ${suggestion}`)
        } else {
          console.log(`  ❌ ${t}`)
        }
      })
    }
    
    // Check naming convention issues
    console.log('\n🔍 Naming Convention Check:\n')
    
    const namingIssues = []
    
    // Check if tables exist with wrong names
    if (existing.includes('notifications') && !existing.includes('system_notifications')) {
      namingIssues.push({ table: 'notifications', shouldBe: 'system_notifications', reason: 'Should use system_ prefix' })
    }
    
    if (namingIssues.length > 0) {
      console.log('⚠️  Naming Convention Issues:')
      namingIssues.forEach(({ table, shouldBe, reason }) => {
        console.log(`  ${table} → ${shouldBe}`)
        console.log(`    Reason: ${reason}\n`)
      })
    } else {
      console.log('✅ All existing tables follow naming conventions!')
    }
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

checkPhase2Tables()

