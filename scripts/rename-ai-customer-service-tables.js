const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL
});

async function renameTables() {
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
        // Check if new table already exists
        const check = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [newName]
        );
        
        if (check.rows[0].exists) {
          console.log(`⏭️  ${newName} already exists, skipping`);
          continue;
        }
        
        // Check if old table exists
        const checkOld = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [table]
        );
        
        if (!checkOld.rows[0].exists) {
          console.log(`⏭️  ${table} does not exist, skipping`);
          continue;
        }
        
        // Rename the table
        await client.query(`ALTER TABLE ${table} RENAME TO ${newName}`);
        console.log(`✅ Renamed ${table} to ${newName}`);
      } catch (e) {
        console.log(`❌ Error renaming ${table}:`, e.message.substring(0, 100));
      }
    }
    
    await client.end();
  } catch (e) {
    console.error('Fatal error:', e.message);
    process.exit(1);
  }
}

renameTables();

