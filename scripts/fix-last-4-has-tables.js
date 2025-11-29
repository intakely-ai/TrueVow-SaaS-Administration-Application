const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL
});

async function fixLast4() {
  try {
    await client.connect();
    
    // has_* tables -> system_has_* (they're system-level helper tables)
    const hasTables = [
      { old: 'system_has_contact_id', new: 'system_has_contact_id' },
      { old: 'system_has_id', new: 'system_has_id' },
      { old: 'system_has_practice_area_id', new: 'system_has_practice_area_id' },
      { old: 'system_has_source_id', new: 'system_has_source_id' },
    ];
    
    let fixed = 0;
    let skipped = 0;
    
    for (const { old, new: newName } of hasTables) {
      try {
        const checkOld = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [old]
        );
        
        const checkNew = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [newName]
        );
        
        if (checkOld.rows[0].exists && !checkNew.rows[0].exists) {
          await client.query(`ALTER TABLE ${old} RENAME TO ${newName}`);
          console.log(`✅ Renamed ${old} → ${newName}`);
          fixed++;
        } else if (checkNew.rows[0].exists) {
          if (checkOld.rows[0].exists) {
            await client.query(`DROP TABLE IF EXISTS ${old} CASCADE`);
            console.log(`✅ Dropped duplicate ${old} (${newName} exists)`);
            fixed++;
          } else {
            console.log(`⏭️  ${newName} already exists`);
            skipped++;
          }
        } else {
          console.log(`⏭️  ${old} doesn't exist`);
          skipped++;
        }
      } catch (e) {
        console.log(`❌ Error fixing ${old}:`, e.message.substring(0, 100));
      }
    }
    
    console.log(`\n📊 Summary: ${fixed} fixed, ${skipped} skipped`);
    
    await client.end();
  } catch (e) {
    console.error('Fatal error:', e.message);
    process.exit(1);
  }
}

fixLast4();

