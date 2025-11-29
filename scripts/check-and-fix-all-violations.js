const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL
});

const violations = [
  { old: 'core_addresses', new: 'core_addresses' },
  { old: 'integration_api_keys', new: 'integration_api_keys' },
  { old: 'system_communications_log', new: 'system_communications_log' },
  { old: 'core_contact_tags', new: 'core_contact_tags' },
  { old: 'core_contacts', new: 'core_contacts' },
  { old: 'config_custom_field_values', new: 'config_custom_field_values' },
  { old: 'config_custom_fields', new: 'config_custom_fields' },
  { old: 'tenant_customer_success_metrics', new: 'tenant_customer_success_metrics' },
  { old: 'pricing_discount_codes', new: 'pricing_discount_codes' },
  { old: 'integration_email_providers', new: 'integration_email_providers' },
  { old: 'config_feature_flags', new: 'config_feature_flags' },
  { old: 'integration_catalog', new: 'integration_catalog' },
  { old: 'billing_invoices', new: 'billing_invoices' },
  { old: 'sales_leads', new: 'sales_leads' },
  { old: 'system_organization_teams', new: 'system_organization_teams' },
  { old: 'sales_partners', new: 'sales_partners' },
  { old: 'billing_payment_methods', new: 'billing_payment_methods' },
  { old: 'billing_transactions', new: 'billing_transactions' },
  { old: 'analytics_platform', new: 'analytics_platform' },
  { old: 'system_report_runs', new: 'system_report_runs' },
  { old: 'system_report_templates', new: 'system_report_templates' },
  { old: 'system_role_permissions', new: 'system_role_permissions' },
  { old: 'system_staff_availability', new: 'system_staff_availability' },
  { old: 'pricing_subscriptions', new: 'pricing_subscriptions' },
  { old: 'system_tasks', new: 'system_tasks' },
  { old: 'core_tenants', new: 'core_tenants' },
  { old: 'sales_territories', new: 'sales_territories' },
  { old: 'system_timesheet_entries', new: 'system_timesheet_entries' },
  { old: 'billing_usage_events', new: 'billing_usage_events' },
  { old: 'core_user_roles', new: 'core_user_roles' },
  { old: 'core_users', new: 'core_users' },
  { old: 'integration_webhook_logs', new: 'integration_webhook_logs' },
  { old: 'integration_webhooks', new: 'integration_webhooks' },
];

async function fixViolations() {
  try {
    await client.connect();
    
    let fixed = 0;
    let skipped = 0;
    let errors = 0;
    
    for (const { old, new: newName } of violations) {
      try {
        // Check if old table exists
        const checkOld = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [old]
        );
        
        // Check if new table exists
        const checkNew = await client.query(
          `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = $1)`,
          [newName]
        );
        
        if (checkOld.rows[0].exists && !checkNew.rows[0].exists) {
          // Rename the table
          await client.query(`ALTER TABLE ${old} RENAME TO ${newName}`);
          console.log(`✅ Renamed ${old} → ${newName}`);
          fixed++;
        } else if (checkNew.rows[0].exists) {
          // New table already exists, drop old one if it exists
          if (checkOld.rows[0].exists) {
            await client.query(`DROP TABLE IF EXISTS ${old} CASCADE`);
            console.log(`✅ Dropped duplicate ${old} (${newName} exists)`);
            fixed++;
          } else {
            console.log(`⏭️  ${newName} already exists, ${old} doesn't exist`);
            skipped++;
          }
        } else if (!checkOld.rows[0].exists) {
          console.log(`⏭️  ${old} doesn't exist, skipping`);
          skipped++;
        }
      } catch (e) {
        console.log(`❌ Error fixing ${old}:`, e.message.substring(0, 100));
        errors++;
      }
    }
    
    console.log(`\n📊 Summary: ${fixed} fixed, ${skipped} skipped, ${errors} errors`);
    
    await client.end();
  } catch (e) {
    console.error('Fatal error:', e.message);
    process.exit(1);
  }
}

fixViolations();

