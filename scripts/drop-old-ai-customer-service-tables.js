const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL
});

async function dropOldTables() {
  try {
    await client.connect();
    
    const tables = [
      'ai_customer_service_config',
      'ai_customer_service_capabilities',
      'ai_customer_service_conversations',
      'ai_customer_service_responses',
      'ai_escalation_rules'
    ];
    
    for (const table of tables) {
      const newName = `support_${table}`;
      
      try {
        // Check if new table exists
        const checkNew = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [newName]
        );
        
        // Check if old table exists
        const checkOld = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [table]
        );
        
        if (checkNew.rows[0].exists && checkOld.rows[0].exists) {
          // Both exist, drop the old one
          await client.query(`DROP TABLE IF EXISTS ${table} CASCADE`);
          console.log(`✅ Dropped old table ${table} (${newName} exists)`);
        } else if (checkOld.rows[0].exists && !checkNew.rows[0].exists) {
          // Only old exists, rename it
          await client.query(`ALTER TABLE ${table} RENAME TO ${newName}`);
          console.log(`✅ Renamed ${table} to ${newName}`);
        } else {
          console.log(`⏭️  ${table} does not exist or already handled`);
        }
      } catch (e) {
        console.log(`❌ Error handling ${table}:`, e.message.substring(0, 100));
      }
    }
    
    await client.end();
  } catch (e) {
    console.error('Fatal error:', e.message);
    process.exit(1);
  }
}

dropOldTables();

