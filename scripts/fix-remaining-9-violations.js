const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL
});

async function fixRemaining() {
  try {
    await client.connect();
    
    // Auth tables -> system_auth_* (they're system-level auth tables)
    const authTables = [
      { old: 'system_auth_2fa_verification_attempts', new: 'system_auth_2fa_verification_attempts' },
      { old: 'system_auth_sso_providers', new: 'system_auth_sso_providers' },
      { old: 'system_auth_sso_sessions', new: 'system_auth_sso_sessions' },
      { old: 'system_auth_sso_user_mappings', new: 'system_auth_sso_user_mappings' },
      { old: 'system_auth_two_factor', new: 'system_auth_two_factor' },
    ];
    
    let fixed = 0;
    let skipped = 0;
    
    for (const { old, new: newName } of authTables) {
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
    
    // Check has_* items - these are likely views or types
    console.log('\n📋 Checking has_* items (likely views/types):');
    const hasItems = ['system_has_contact_id', 'system_has_id', 'system_has_practice_area_id', 'system_has_source_id'];
    for (const item of hasItems) {
      try {
        const isTable = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [item]
        );
        const isView = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.views WHERE table_name = $1)`,
          [item]
        );
        const isType = await client.query(
          `SELECT EXISTS(SELECT 1 FROM pg_type WHERE typname = $1)`,
          [item]
        );
        
        if (isTable.rows[0].exists) {
          console.log(`  ⚠️  ${item} is a TABLE (needs prefix)`);
        } else if (isView.rows[0].exists) {
          console.log(`  ℹ️  ${item} is a VIEW (acceptable)`);
        } else if (isType.rows[0].exists) {
          console.log(`  ℹ️  ${item} is a TYPE (acceptable)`);
        } else {
          console.log(`  ❓ ${item} not found`);
        }
      } catch (e) {
        console.log(`  ❌ Error checking ${item}:`, e.message.substring(0, 50));
      }
    }
    
    console.log(`\n📊 Summary: ${fixed} fixed, ${skipped} skipped`);
    
    await client.end();
  } catch (e) {
    console.error('Fatal error:', e.message);
    process.exit(1);
  }
}

fixRemaining();

