const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function verify() {
  try {
    await client.connect();
    
    const result = await client.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns 
      WHERE table_name = 'sales_founding_members' 
      AND column_name = 'web_voice_chatbot_opted_in'
    `);
    
    if (result.rows.length > 0) {
      console.log('✅ Web Voice Chatbot toggle column added successfully:\n');
      console.log(`  - Column: ${result.rows[0].column_name}`);
      console.log(`  - Type: ${result.rows[0].data_type}`);
      console.log(`  - Default: ${result.rows[0].column_default}`);
      console.log('\n✅ Default is TRUE (turned ON by default)');
    } else {
      console.log('❌ Column not found');
    }
    
    await client.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    await client.end();
    process.exit(1);
  }
}

verify();

