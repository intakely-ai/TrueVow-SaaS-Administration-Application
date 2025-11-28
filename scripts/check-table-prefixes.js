/**
 * Check Table Prefix Compliance
 * 
 * Verifies all tables follow the prefix taxonomy convention
 */

const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})

const VALID_PREFIXES = [
  'core_',
  'support_',
  'pricing_',
  'billing_',
  'system_',
  'integration_',
  'analytics_',
  'tenant_',
  'sales_',
  'config_',
  'marketing_' // Allow marketing_ for marketing automation tables
]

async function checkTablePrefixes() {
  await client.connect()
  
  try {
    // Get all tables
    const { rows: tables } = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        AND table_name NOT LIKE 'pg_%'
        AND table_name NOT LIKE '_prisma%'
      ORDER BY table_name
    `)

    console.log(`\n📊 Found ${tables.length} tables\n`)
    
    const violations = []
    const validTables = []
    const prefixCounts = {}

    for (const { table_name } of tables) {
      const hasPrefix = VALID_PREFIXES.some(prefix => table_name.startsWith(prefix))
      
      if (!hasPrefix) {
        violations.push(table_name)
      } else {
        validTables.push(table_name)
        const prefix = VALID_PREFIXES.find(p => table_name.startsWith(p))
        prefixCounts[prefix] = (prefixCounts[prefix] || 0) + 1
      }
    }

    console.log('✅ Valid Tables (with prefixes):')
    console.log(`   Total: ${validTables.length}`)
    console.log('\n📈 Prefix Distribution:')
    Object.entries(prefixCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([prefix, count]) => {
        console.log(`   ${prefix.padEnd(15)} ${count} tables`)
      })

    if (violations.length > 0) {
      console.log('\n❌ Tables WITHOUT Valid Prefixes:')
      violations.forEach(table => {
        console.log(`   - ${table}`)
      })
    } else {
      console.log('\n✅ All tables have valid prefixes!')
    }

    return { violations, validTables, prefixCounts }
  } finally {
    await client.end()
  }
}

checkTablePrefixes()
  .then(({ violations }) => {
    if (violations.length > 0) {
      process.exit(1)
    } else {
      process.exit(0)
    }
  })
  .catch(error => {
    console.error('Error:', error.message)
    process.exit(1)
  })

