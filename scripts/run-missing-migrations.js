/**
 * Run Missing Migrations
 * 
 * Automatically runs migrations that create missing tables
 */

const fs = require('fs')
const path = require('path')
const { Client } = require('pg')
require('dotenv').config({ path: '.env.local' })

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})

// Migrations that create missing tables (in order)
const MISSING_TABLE_MIGRATIONS = [
  '012_central_tag_system.sql', // integration_email_domains
  '020_email_templates_collision_detection.sql', // support_ticket_collisions, support_csat_surveys, support_analytics_metrics
  '021_customer_self_service_portal.sql', // customer_portal_*
  '021_sso_2fa_schema.sql', // auth_*
  '022_advanced_automation_workflows.sql', // support_automation_*
  '023_sso_2fa.sql', // sso_*
  '024_ai_customer_service_empathy.sql', // ai_customer_service_*
  '025_analytics_events.sql', // analytics_events
  '025_escalation_sla_system.sql', // support_sla_*, support_cs_territory_assignments, support_on_duty_schedule
  '026_team_activity_feed.sql', // support_team_activity_feed
  '027_agent_performance_metrics.sql', // support_agent_performance_metrics
  '028_truevow_customer_interaction_recording.sql' // tenant_recording_config, support_interaction_recordings, support_recording_*
]

async function runMissingMigrations() {
  await client.connect()
  
  try {
    console.log('\n🚀 Running missing migrations...\n')
    
    const migrationsDir = path.join(__dirname, '..', 'supabase', 'migrations')
    let successCount = 0
    let errorCount = 0
    
    for (const migrationFile of MISSING_TABLE_MIGRATIONS) {
      const filePath = path.join(migrationsDir, migrationFile)
      
      if (!fs.existsSync(filePath)) {
        console.log(`⚠️  Migration file not found: ${migrationFile}`)
        continue
      }
      
      try {
        console.log(`📄 Running: ${migrationFile}`)
        const sql = fs.readFileSync(filePath, 'utf8')
        await client.query(sql)
        console.log(`✅ Completed: ${migrationFile}\n`)
        successCount++
      } catch (error) {
        // Check if error is because table already exists
        if (error.message.includes('already exists') || error.message.includes('duplicate')) {
          console.log(`⏭️  Skipped (already exists): ${migrationFile}\n`)
        } else {
          console.error(`❌ Error in ${migrationFile}:`, error.message)
          console.log('')
          errorCount++
        }
      }
    }
    
    console.log(`\n📊 Summary:`)
    console.log(`   ✅ Success: ${successCount}`)
    console.log(`   ❌ Errors: ${errorCount}`)
    console.log(`   ⏭️  Skipped: ${MISSING_TABLE_MIGRATIONS.length - successCount - errorCount}`)
    
    return { successCount, errorCount }
  } finally {
    await client.end()
  }
}

runMissingMigrations()
  .then(({ errorCount }) => {
    process.exit(errorCount > 0 ? 1 : 0)
  })
  .catch(error => {
    console.error('Fatal error:', error.message)
    process.exit(1)
  })

