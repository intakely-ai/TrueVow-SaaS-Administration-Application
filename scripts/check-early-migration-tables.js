const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkEarlyMigrationTables() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // Tables from early migrations (003, 004) that used old naming
    const oldNamingTables = [
      'tenant_accounts',
      'subscription_plans',
      'subscription_tenants',
      'subscription_plan_features',
      'subscription_history',
    ]
    
    // Tables with correct naming convention
    const correctNamingTables = [
      'core_tenants',
      'pricing_tiers',
      'pricing_subscriptions',
      'pricing_plan_features',
      'pricing_subscription_history',
    ]
    
    const allTables = [...oldNamingTables, ...correctNamingTables]
    
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = ANY($1)
      ORDER BY table_name
    `, [allTables])
    
    const existing = result.rows.map(row => row.table_name)
    
    console.log('📋 Early Migration Tables Status:\n')
    
    const oldExist = oldNamingTables.filter(t => existing.includes(t))
    const correctExist = correctNamingTables.filter(t => existing.includes(t))
    
    if (oldExist.length > 0) {
      console.log('⚠️  OLD NAMING (need to rename):')
      oldExist.forEach(t => {
        const correct = correctNamingTables[oldNamingTables.indexOf(t)]
        console.log(`  ${t} → ${correct}`)
      })
      console.log('')
    }
    
    if (correctExist.length > 0) {
      console.log('✅ CORRECT NAMING (already standardized):')
      correctExist.forEach(t => console.log(`  ${t}`))
      console.log('')
    }
    
    // Check for duplicates
    const duplicates = []
    for (let i = 0; i < oldNamingTables.length; i++) {
      if (existing.includes(oldNamingTables[i]) && existing.includes(correctNamingTables[i])) {
        duplicates.push({
          old: oldNamingTables[i],
          new: correctNamingTables[i]
        })
      }
    }
    
    if (duplicates.length > 0) {
      console.log('⚠️  DUPLICATES (both old and new exist):')
      duplicates.forEach(({ old, new: newName }) => {
        console.log(`  ${old} AND ${newName} both exist - need to consolidate`)
      })
    }
    
    // Summary
    console.log('\n📊 Summary:')
    console.log(`  Old naming tables: ${oldExist.length}/${oldNamingTables.length}`)
    console.log(`  Correct naming tables: ${correctExist.length}/${correctNamingTables.length}`)
    console.log(`  Duplicates: ${duplicates.length}`)
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

checkEarlyMigrationTables()

