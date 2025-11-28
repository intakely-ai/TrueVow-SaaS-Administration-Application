/**
 * Find Missing Tables from Migration Files
 * 
 * Checks which tables defined in migration files don't exist in database
 */

const fs = require('fs')
const path = require('path')
const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})

async function findMissingTables() {
  await client.connect()
  
  try {
    // Get all existing tables
    const { rows: existingTables } = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        AND table_name NOT LIKE 'pg_%'
        AND table_name NOT LIKE '_prisma%'
    `)
    
    const existingTableNames = new Set(existingTables.map(t => t.table_name))
    
    // Read all migration files
    const migrationsDir = path.join(__dirname, '..', 'supabase', 'migrations')
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort()
    
    const tablesInMigrations = new Set()
    const missingTables = []
    
    console.log('\n🔍 Scanning migration files...\n')
    
    for (const file of migrationFiles) {
      const filePath = path.join(migrationsDir, file)
      const content = fs.readFileSync(filePath, 'utf8')
      
      // Extract table names from CREATE TABLE statements
      const createTableRegex = /CREATE TABLE (?:IF NOT EXISTS )?([a-z_]+)/gi
      let match
      
      while ((match = createTableRegex.exec(content)) !== null) {
        const tableName = match[1].toLowerCase()
        tablesInMigrations.add(tableName)
        
        if (!existingTableNames.has(tableName)) {
          missingTables.push({
            table: tableName,
            migration: file
          })
        }
      }
    }
    
    console.log(`📊 Found ${tablesInMigrations.size} tables in migration files`)
    console.log(`📊 Found ${existingTableNames.size} tables in database`)
    
    if (missingTables.length > 0) {
      console.log(`\n❌ Missing Tables (${missingTables.length}):\n`)
      missingTables.forEach(({ table, migration }) => {
        console.log(`   - ${table.padEnd(50)} (from ${migration})`)
      })
    } else {
      console.log('\n✅ All tables from migrations exist in database!')
    }
    
    return { missingTables, tablesInMigrations, existingTableNames }
  } finally {
    await client.end()
  }
}

findMissingTables()
  .then(({ missingTables }) => {
    if (missingTables.length > 0) {
      console.log(`\n⚠️  Found ${missingTables.length} missing tables`)
      process.exit(1)
    } else {
      process.exit(0)
    }
  })
  .catch(error => {
    console.error('Error:', error.message)
    process.exit(1)
  })

