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
      AND column_name IN (
        'intake_services_opted_in',
        'settle_services_opted_in',
        'draft_services_opted_in',
        'custom_toggle_condition',
        'customer_notes',
        'custom_toggle_set_by',
        'custom_toggle_set_at'
      )
      ORDER BY column_name
    `);
    
    console.log('✅ New columns added to sales_founding_members:\n');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (default: ${col.column_default || 'NULL'})`);
    });
    
    if (result.rows.length === 7) {
      console.log('\n✅ All 7 new columns successfully added!');
    } else {
      console.log(`\n⚠️  Expected 7 columns, found ${result.rows.length}`);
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

