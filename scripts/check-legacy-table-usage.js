/**
 * Check Legacy Table Usage
 * 
 * Checks if legacy tables are being used (have data or foreign key references)
 */

const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})

async function checkLegacyTables() {
  await client.connect()
  
  try {
    // Get all legacy tables
    const { rows: legacyTables } = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        AND table_name LIKE '%_legacy'
      ORDER BY table_name
    `)
    
    console.log(`\n📊 Found ${legacyTables.length} legacy tables\n`)
    
    const usageResults = []
    
    for (const { table_name } of legacyTables) {
      try {
        // Check row count
        const { rows: countRows } = await client.query(`
          SELECT COUNT(*) as count FROM ${table_name}
        `)
        const rowCount = parseInt(countRows[0].count)
        
        // Check foreign key references
        const { rows: fkRows } = await client.query(`
          SELECT 
            tc.table_name as referencing_table,
            kcu.column_name as referencing_column
          FROM information_schema.table_constraints tc
          JOIN information_schema.key_column_usage kcu
            ON tc.constraint_name = kcu.constraint_name
          WHERE tc.constraint_type = 'FOREIGN KEY'
            AND kcu.referenced_table_name = '${table_name}'
        `)
        
        const isUsed = rowCount > 0 || fkRows.length > 0
        
        usageResults.push({
          table: table_name,
          rowCount,
          foreignKeyReferences: fkRows.length,
          isUsed
        })
        
        if (isUsed) {
          console.log(`⚠️  ${table_name.padEnd(50)} - IN USE (${rowCount} rows, ${fkRows.length} FK refs)`)
        } else {
          console.log(`✅ ${table_name.padEnd(50)} - NOT USED (can be dropped)`)
        }
      } catch (error) {
        console.error(`❌ Error checking ${table_name}:`, error.message)
      }
    }
    
    const usedTables = usageResults.filter(r => r.isUsed)
    const unusedTables = usageResults.filter(r => !r.isUsed)
    
    console.log(`\n📊 Summary:`)
    console.log(`   ⚠️  In Use: ${usedTables.length}`)
    console.log(`   ✅ Not Used: ${unusedTables.length}`)
    
    return { usedTables, unusedTables }
  } finally {
    await client.end()
  }
}

checkLegacyTables()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Error:', error.message)
    process.exit(1)
  })


