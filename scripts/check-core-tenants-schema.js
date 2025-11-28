const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

async function checkSchema() {
  const dbUrl = process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    // Check core_tenants primary key
    const pkResult = await client.query(`
      SELECT a.attname, t.typname, a.attnotnull
      FROM pg_index i
      JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
      JOIN pg_type t ON t.oid = a.atttypid
      WHERE i.indrelid = 'core_tenants'::regclass
      AND i.indisprimary
    `)
    
    console.log('core_tenants primary key columns:')
    pkResult.rows.forEach(row => {
      console.log(`  - ${row.attname} (${row.typname}, not null: ${row.attnotnull})`)
    })
    
    // Check if tenant_id column exists and its type
    const colResult = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'core_tenants'
      AND column_name LIKE '%tenant%'
    `)
    
    console.log('\ncore_tenants tenant-related columns:')
    colResult.rows.forEach(row => {
      console.log(`  - ${row.column_name} (${row.data_type}, nullable: ${row.is_nullable})`)
    })
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await client.end()
  }
}

checkSchema()

