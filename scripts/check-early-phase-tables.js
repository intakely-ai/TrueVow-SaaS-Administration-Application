const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkEarlyPhaseTables() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // Tables mentioned in early migrations (003, 004) that should exist
    const earlyPhaseTables = [
      // From migration 003
      'tenant_accounts',
      'subscription_plans',
      'subscription_tenants',
      'billing_invoices',
      'billing_transactions',
      'billing_payment_methods',
      'config_feature_flags',
      'config_tenant_settings',
      'billing_usage_events',
      'system_health_checks',
      
      // From migration 004 (improved)
      'subscription_plan_features',
      'subscription_history',
      'billing_adjustments',
      'config_onboarding_progress',
      'config_provisioning_logs',
      'config_system_tags',
      'config_tenant_tags',
      'config_audit_log',
      'integration_api_keys',
      'integration_catalog',
      'integration_credentials',
      'integration_email_providers',
      'integration_tenant_connections',
      'integration_webhook_logs',
      'integration_webhooks',
      'support_announcements',
      'support_email_logs',
      'support_email_templates',
      'support_messages',
      'support_notifications',
      'support_sms_templates',
      'support_tickets',
      'referral_affiliates',
      'referral_regional_teams',
      'referral_team_members',
      'referral_tracking',
      'analytics_channel_usage',
      'analytics_platform',
      'channel_catalog',
      'channel_lead_attribution',
      'channel_tenant_connections',
    ]
    
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = ANY($1)
      ORDER BY table_name
    `, [earlyPhaseTables])
    
    const existing = result.rows.map(row => row.table_name)
    const missing = earlyPhaseTables.filter(t => !existing.includes(t))
    
    console.log('📋 Early Phase Tables Check:\n')
    console.log(`✅ Existing: ${existing.length}/${earlyPhaseTables.length}`)
    console.log(`❌ Missing: ${missing.length}\n`)
    
    if (missing.length > 0) {
      console.log('Missing tables:')
      missing.forEach(t => console.log(`  - ${t}`))
    }
    
    // Check for naming convention issues
    console.log('\n🔍 Naming Convention Check:\n')
    
    const namingIssues = []
    
    // Check subscription_* vs pricing_*
    if (existing.includes('subscription_plans') && !existing.includes('pricing_tiers')) {
      namingIssues.push({ table: 'subscription_plans', shouldBe: 'pricing_tiers', reason: 'Should use pricing_* prefix' })
    }
    if (existing.includes('subscription_tenants') && !existing.includes('pricing_subscriptions')) {
      namingIssues.push({ table: 'subscription_tenants', shouldBe: 'pricing_subscriptions', reason: 'Should use pricing_* prefix' })
    }
    if (existing.includes('subscription_plan_features') && !existing.includes('pricing_plan_features')) {
      namingIssues.push({ table: 'subscription_plan_features', shouldBe: 'pricing_plan_features', reason: 'Should use pricing_* prefix' })
    }
    if (existing.includes('subscription_history') && !existing.includes('pricing_subscription_history')) {
      namingIssues.push({ table: 'subscription_history', shouldBe: 'pricing_subscription_history', reason: 'Should use pricing_* prefix' })
    }
    
    // Check tenant_accounts vs core_tenants
    if (existing.includes('tenant_accounts') && !existing.includes('core_tenants')) {
      namingIssues.push({ table: 'tenant_accounts', shouldBe: 'core_tenants', reason: 'Should use core_* prefix' })
    }
    
    if (namingIssues.length > 0) {
      console.log('⚠️  Naming Convention Issues:')
      namingIssues.forEach(({ table, shouldBe, reason }) => {
        console.log(`  ${table} → ${shouldBe}`)
        console.log(`    Reason: ${reason}\n`)
      })
    } else {
      console.log('✅ All tables follow naming conventions!')
    }
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

checkEarlyPhaseTables()

