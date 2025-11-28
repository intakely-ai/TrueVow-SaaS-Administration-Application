const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const MIGRATION_FILE = path.join(__dirname, '..', 'supabase', 'migrations', '023_phase3_outcome_billing_marketing.sql');

async function runMigration() {
  const client = new Client({
    connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('🔌 Connecting to database...');
    await client.connect();
    console.log('✅ Connected\n');

    console.log('📄 Reading migration file...');
    const sql = fs.readFileSync(MIGRATION_FILE, 'utf8');
    console.log(`✅ Read ${(sql.length / 1024).toFixed(2)} KB\n`);

    console.log('🚀 Executing migration...');
    console.log('   This may take a few moments...\n');
    
    const startTime = Date.now();
    await client.query(sql);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log(`✅ Migration completed successfully in ${duration}s\n`);

    // Verify tables were created
    console.log('🔍 Verifying created tables...');
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND (
        table_name LIKE 'billing_outcome%' 
        OR table_name LIKE 'billing_free%'
        OR table_name LIKE 'billing_settlement%'
        OR table_name LIKE 'sales_founding%'
        OR table_name LIKE 'sales_referrals'
        OR table_name LIKE 'marketing_%'
      )
      ORDER BY table_name
    `);
    
    const createdTables = result.rows.map(r => r.table_name);
    console.log(`✅ Found ${createdTables.length} new tables:\n`);
    createdTables.forEach((table, i) => {
      console.log(`   ${i + 1}. ${table}`);
    });
    
    await client.end();
    console.log('\n✅ Migration verification complete!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:');
    console.error(error.message);
    if (error.position) {
      console.error(`   Position: ${error.position}`);
    }
    await client.end();
    process.exit(1);
  }
}

runMigration();

