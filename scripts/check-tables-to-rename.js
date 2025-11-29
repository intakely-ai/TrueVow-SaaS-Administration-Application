const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkTablesToRename() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // Check for tables that might need renaming
    const tablesToCheck = [
      'subscription_plans',
      'subscription_tenants',
      'subscription_plan_features',
      'subscription_history',
      'notifications',
      'billing_usage_events',
      'pricing_tiers',
      'pricing_subscriptions',
      'pricing_plan_features',
      'pricing_subscription_history',
      'system_notifications',
      'support_notifications',
      'tenant_notifications',
      'billing_usage_events',
    ]
    
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = ANY($1)
      ORDER BY table_name
    `, [tablesToCheck])
    
    const existing = result.rows.map(row => row.table_name)
    
    console.log('📋 Existing tables:')
    existing.forEach(t => console.log(`  ✅ ${t}`))
    
    console.log('\n🔍 Tables to check for renaming:')
    
    // Check subscription_* vs pricing_*
    if (existing.includes('subscription_plans') && !existing.includes('pricing_tiers')) {
      console.log('  ⚠️  subscription_plans → pricing_tiers (standardize to pricing_*)')
    }
    if (existing.includes('subscription_tenants') && !existing.includes('pricing_subscriptions')) {
      console.log('  ⚠️  subscription_tenants → pricing_subscriptions (standardize to pricing_*)')
    }
    if (existing.includes('subscription_plan_features') && !existing.includes('pricing_plan_features')) {
      console.log('  ⚠️  subscription_plan_features → pricing_plan_features (standardize to pricing_*)')
    }
    if (existing.includes('subscription_history') && !existing.includes('pricing_subscription_history')) {
      console.log('  ⚠️  subscription_history → pricing_subscription_history (standardize to pricing_*)')
    }
    
    // Check notifications
    if (existing.includes('notifications') && !existing.includes('system_notifications')) {
      console.log('  ⚠️  notifications → system_notifications (add system_ prefix)')
    }
    
    // Check usage_events
    if (existing.includes('billing_usage_events') && existing.includes('billing_usage_events')) {
      console.log('  ℹ️  usage_events and billing_usage_events both exist - need to determine if different purposes')
    } else if (existing.includes('billing_usage_events') && !existing.includes('billing_usage_events')) {
      console.log('  ⚠️  usage_events → billing_usage_events (standardize to billing_*)')
    }
    
    // Check for duplicates
    if (existing.includes('pricing_tiers') && existing.includes('subscription_plans')) {
      console.log('  ⚠️  DUPLICATE: Both pricing_tiers and subscription_plans exist - need to consolidate')
    }
    if (existing.includes('pricing_subscriptions') && existing.includes('subscription_tenants')) {
      console.log('  ⚠️  DUPLICATE: Both pricing_subscriptions and subscription_tenants exist - need to consolidate')
    }
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

checkTablesToRename()

