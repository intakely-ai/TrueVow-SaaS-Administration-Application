const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function checkSchema() {
  try {
    await client.connect();
    
    const result = await client.query(`
      SELECT 
        column_name, 
        data_type,
        is_nullable,
        column_default
      FROM information_schema.columns 
      WHERE table_name = 'pricing_tiers'
      ORDER BY ordinal_position
    `);
    
    console.log('=== pricing_tiers Schema ===');
    result.rows.forEach(col => {
      console.log(`${col.column_name}: ${col.data_type} ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`);
    });
    
    // Check primary key
    const pkResult = await client.query(`
      SELECT 
        a.attname AS column_name
      FROM pg_index i
      JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
      WHERE i.indrelid = 'pricing_tiers'::regclass
      AND i.indisprimary = true
    `);
    
    console.log('\n=== Primary Key ===');
    console.log(pkResult.rows.map(r => r.column_name).join(', '));
    
    await client.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    await client.end();
    process.exit(1);
  }
}

checkSchema();

