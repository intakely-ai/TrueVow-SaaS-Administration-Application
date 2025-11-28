const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkTables() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // Check tenant-related tables
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND (table_name LIKE '%tenant%' OR table_name LIKE '%core%' OR table_name = 'tenant_accounts')
      ORDER BY table_name
    `)
    
    console.log('Tenant/Core tables found:')
    result.rows.forEach(row => console.log(`  - ${row.table_name}`))
    
    // Check if pgvector extension exists
    const extResult = await client.query(`
      SELECT EXISTS (
        SELECT FROM pg_extension WHERE extname = 'vector'
      )
    `)
    console.log(`\npgvector extension installed: ${extResult.rows[0].exists}`)
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

checkTables()

