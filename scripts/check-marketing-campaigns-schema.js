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
      SELECT column_name, data_type
      FROM information_schema.columns 
      WHERE table_name = 'marketing_campaigns'
      ORDER BY ordinal_position
    `);
    
    console.log('=== marketing_campaigns Schema ===');
    if (result.rows.length > 0) {
      result.rows.forEach(col => {
        console.log(`${col.column_name}: ${col.data_type}`);
      });
    } else {
      console.log('Table does not exist');
    }
    
    await client.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    await client.end();
    process.exit(1);
  }
}

checkSchema();

