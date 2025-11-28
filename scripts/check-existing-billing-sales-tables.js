const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

const client = new Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function checkTables() {
  try {
    await client.connect();
    
    // Check for billing_* tables
    const billingResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE 'billing_%' 
      ORDER BY table_name
    `);
    
    // Check for sales_* tables
    const salesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE 'sales_%' 
      ORDER BY table_name
    `);
    
    const billingTables = billingResult.rows.map(r => r.table_name);
    const salesTables = salesResult.rows.map(r => r.table_name);
    
    console.log('=== Existing Billing Tables ===');
    console.log(billingTables.length > 0 ? billingTables.join(', ') : '(none)');
    console.log(`\nTotal: ${billingTables.length}`);
    
    console.log('\n=== Existing Sales Tables ===');
    console.log(salesTables.length > 0 ? salesTables.join(', ') : '(none)');
    console.log(`\nTotal: ${salesTables.length}`);
    
    // Check for specific tables from migration
    const newTables = [
      'billing_usage_pricing_rules',
      'billing_usage_invoice_items',
      'billing_prepaid_credits',
      'billing_prepaid_balance',
      'sales_onboarding_templates',
      'sales_onboarding_tasks',
      'sales_onboarding_progress',
      'sales_pipeline_stages',
      'sales_cycle_tracking',
      'sales_stage_automation',
      'sales_provisioning_workflows',
      'sales_provisioning_executions',
      'sales_container_provisioning',
      'sales_implementation_tasks',
      'sales_llm_agents',
      'sales_llm_conversations',
      'sales_llm_messages',
      'sales_llm_performance',
      'sales_reminders',
      'sales_nudges',
      'sales_scripts',
      'sales_script_usage',
      'sales_demos',
      'sales_meetings',
      'sales_calendar_integrations',
      'sales_qualification_criteria',
      'sales_qualifications',
      'sales_followups',
      'sales_closing_activities'
    ];
    
    console.log('\n=== Checking New Tables from Migration ===');
    const allTables = [...billingTables, ...salesTables];
    const existing = newTables.filter(t => allTables.includes(t));
    const missing = newTables.filter(t => !allTables.includes(t));
    
    if (existing.length > 0) {
      console.log(`\n⚠️  Already exist (${existing.length}):`, existing.join(', '));
    }
    if (missing.length > 0) {
      console.log(`\n✅ Will be created (${missing.length}):`, missing.join(', '));
    }
    
    await client.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    await client.end();
    process.exit(1);
  }
}

checkTables();

