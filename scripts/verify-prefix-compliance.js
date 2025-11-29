/**
 * Verify Prefix Taxonomy Compliance
 */

const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

const PREFIXES = [
  'security_llm_',
  'security_', // Also accept security_* (for backward compatibility)
  'core_',
  'support_',
  'pricing_',
  'billing_',
  'system_',
  'integration_',
  'analytics_',
  'tenant_',
  'sales_',
  'marketing_', // marketing_* is valid
  'config_',
  'v_' // Views
]

async function main() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  
  if (!dbUrl) {
    console.error('❌ ADMIN_DATABASE_URL not set')
    process.exit(1)
  }

  const client = new Client({
    connectionString: dbUrl
  })

  try {
    await client.connect()
    
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `)

    const allTables = result.rows.map(r => r.table_name)
    const violations = []
    const valid = []

    for (const table of allTables) {
      let hasPrefix = false
      for (const prefix of PREFIXES) {
        if (table.startsWith(prefix)) {
          hasPrefix = true
          valid.push(table)
          break
        }
      }
      
      if (!hasPrefix) {
        violations.push(table)
      }
    }

    console.log('\n📊 Prefix Taxonomy Compliance Report')
    console.log('═'.repeat(60))
    console.log(`Total tables: ${allTables.length}`)
    console.log(`✅ Valid prefixes: ${valid.length}`)
    console.log(`⚠️  Violations: ${violations.length}`)
    
    if (violations.length > 0) {
      console.log('\n⚠️  Tables without proper prefix:')
      violations.forEach(table => {
        console.log(`   - ${table}`)
      })
    } else {
      console.log('\n✅ All tables follow prefix taxonomy!')
    }
    
    const complianceRate = ((valid.length / allTables.length) * 100).toFixed(1)
    console.log(`\n📈 Compliance Rate: ${complianceRate}%`)
    
  } catch (error) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

main()

