const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkAllTableNames() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // Get all tables
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `)
    
    const tables = result.rows.map(row => row.table_name)
    
    console.log(`Total tables: ${tables.length}\n`)
    
    // Check for tables that need renaming
    const needsRename = []
    
    if (tables.includes('subscription_plans') && tables.includes('pricing_tiers')) {
      needsRename.push({ old: 'subscription_plans', new: 'pricing_tiers', reason: 'Duplicate - standardize to pricing_*' })
    } else if (tables.includes('subscription_plans') && !tables.includes('pricing_tiers')) {
      needsRename.push({ old: 'subscription_plans', new: 'pricing_tiers', reason: 'Standardize to pricing_* prefix' })
    }
    
    if (tables.includes('subscription_tenants') && tables.includes('pricing_subscriptions')) {
      needsRename.push({ old: 'subscription_tenants', new: 'pricing_subscriptions', reason: 'Duplicate - standardize to pricing_*' })
    } else if (tables.includes('subscription_tenants') && !tables.includes('pricing_subscriptions')) {
      needsRename.push({ old: 'subscription_tenants', new: 'pricing_subscriptions', reason: 'Standardize to pricing_* prefix' })
    }
    
    if (tables.includes('subscription_plan_features') && !tables.includes('pricing_plan_features')) {
      needsRename.push({ old: 'subscription_plan_features', new: 'pricing_plan_features', reason: 'Standardize to pricing_* prefix' })
    }
    
    if (tables.includes('subscription_history') && !tables.includes('pricing_subscription_history')) {
      needsRename.push({ old: 'subscription_history', new: 'pricing_subscription_history', reason: 'Standardize to pricing_* prefix' })
    }
    
    if (tables.includes('notifications') && !tables.includes('system_notifications')) {
      needsRename.push({ old: 'notifications', new: 'system_notifications', reason: 'Add system_ prefix for system-level notifications' })
    }
    
    if (tables.includes('billing_usage_events') && tables.includes('billing_usage_events')) {
      // Check if they have different purposes
      const usageEventsCols = await client.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'billing_usage_events' AND table_schema = 'public'
        ORDER BY ordinal_position
      `)
      const billingUsageCols = await client.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'billing_usage_events' AND table_schema = 'public'
        ORDER BY ordinal_position
      `)
      
      if (usageEventsCols.rows.length === billingUsageCols.rows.length) {
        needsRename.push({ old: 'billing_usage_events', new: 'billing_usage_events', reason: 'Standardize to billing_* prefix (if duplicate)' })
      } else {
        console.log('⚠️  usage_events and billing_usage_events have different schemas - keeping both')
      }
    } else if (tables.includes('billing_usage_events') && !tables.includes('billing_usage_events')) {
      needsRename.push({ old: 'billing_usage_events', new: 'billing_usage_events', reason: 'Standardize to billing_* prefix' })
    }
    
    if (needsRename.length > 0) {
      console.log('📋 Tables that need renaming:\n')
      needsRename.forEach(({ old, new: newName, reason }) => {
        console.log(`  ${old} → ${newName}`)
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

checkAllTableNames()

