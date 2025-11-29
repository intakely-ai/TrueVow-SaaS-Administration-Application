/**
 * Find All Tables Defined in Migrations
 * 
 * Scans all migration files and extracts table names
 */

const fs = require('fs')
const path = require('path')

const MIGRATIONS_DIR = path.join(__dirname, '..', 'supabase', 'migrations')

function extractTablesFromMigration(sql) {
  const tables = []
  const createTableRegex = /CREATE TABLE (?:IF NOT EXISTS )?([a-z_]+)/gi
  let match
  
  while ((match = createTableRegex.exec(sql)) !== null) {
    tables.push(match[1])
  }
  
  return tables
}

function main() {
  const migrationFiles = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort()

  const allTables = new Map() // table_name -> [migration files]

  console.log('📋 Scanning all migration files...\n')

  for (const file of migrationFiles) {
    const filePath = path.join(MIGRATIONS_DIR, file)
    const sql = fs.readFileSync(filePath, 'utf8')
    const tables = extractTablesFromMigration(sql)

    for (const table of tables) {
      if (!allTables.has(table)) {
        allTables.set(table, [])
      }
      allTables.get(table).push(file)
    }
  }

  console.log(`Found ${allTables.size} unique tables across ${migrationFiles.length} migrations\n`)

  // Group by migration
  const tablesByMigration = new Map()
  for (const file of migrationFiles) {
    const filePath = path.join(MIGRATIONS_DIR, file)
    const sql = fs.readFileSync(filePath, 'utf8')
    const tables = extractTablesFromMigration(sql)
    
    if (tables.length > 0) {
      tablesByMigration.set(file, tables)
    }
  }

  console.log('📊 Tables by Migration:\n')
  for (const [migration, tables] of Array.from(tablesByMigration.entries()).sort()) {
    console.log(`${migration}:`)
    tables.forEach(table => {
      console.log(`  - ${table}`)
    })
    console.log()
  }

  // Write to file
  const output = {
    totalMigrations: migrationFiles.length,
    totalTables: allTables.size,
    tablesByMigration: Object.fromEntries(tablesByMigration),
    allTables: Array.from(allTables.keys()).sort()
  }

  fs.writeFileSync(
    path.join(__dirname, '..', 'docs', 'ALL_MIGRATION_TABLES.json'),
    JSON.stringify(output, null, 2)
  )

  console.log(`✅ Output written to docs/ALL_MIGRATION_TABLES.json`)
}

main()

