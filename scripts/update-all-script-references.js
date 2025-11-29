const fs = require('fs');
const path = require('path');

// All table renames
const tableRenames = {
  'core_addresses': 'core_addresses',
  'core_contacts': 'core_contacts',
  'core_users': 'core_users',
  'core_tenants': 'core_tenants',
  'core_user_roles': 'core_user_roles',
  'core_contact_tags': 'core_contact_tags',
  'system_communications_log': 'system_communications_log',
  'system_tasks': 'system_tasks',
  'system_timesheet_entries': 'system_timesheet_entries',
  'system_staff_availability': 'system_staff_availability',
  'system_organization_teams': 'system_organization_teams',
  'system_role_permissions': 'system_role_permissions',
  'system_report_templates': 'system_report_templates',
  'system_report_runs': 'system_report_runs',
  'system_auth_2fa_verification_attempts': 'system_auth_2fa_verification_attempts',
  'system_auth_sso_providers': 'system_auth_sso_providers',
  'system_auth_sso_sessions': 'system_auth_sso_sessions',
  'system_auth_sso_user_mappings': 'system_auth_sso_user_mappings',
  'system_auth_two_factor': 'system_auth_two_factor',
  'system_has_contact_id': 'system_has_contact_id',
  'system_has_id': 'system_has_id',
  'system_has_practice_area_id': 'system_has_practice_area_id',
  'system_has_source_id': 'system_has_source_id',
  'integration_api_keys': 'integration_api_keys',
  'integration_email_providers': 'integration_email_providers',
  'integration_webhooks': 'integration_webhooks',
  'integration_webhook_logs': 'integration_webhook_logs',
  'integration_catalog': 'integration_catalog',
  'billing_invoices': 'billing_invoices',
  'billing_payment_methods': 'billing_payment_methods',
  'billing_transactions': 'billing_transactions',
  'billing_usage_events': 'billing_usage_events',
  'pricing_subscriptions': 'pricing_subscriptions',
  'pricing_discount_codes': 'pricing_discount_codes',
  'sales_leads': 'sales_leads',
  'sales_partners': 'sales_partners',
  'sales_territories': 'sales_territories',
  'config_custom_fields': 'config_custom_fields',
  'config_custom_field_values': 'config_custom_field_values',
  'config_feature_flags': 'config_feature_flags',
  'analytics_platform': 'analytics_platform',
  'tenant_customer_success_metrics': 'tenant_customer_success_metrics',
};

function updateFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let updated = false;
    
    for (const [oldName, newName] of Object.entries(tableRenames)) {
      // Replace in various patterns
      const patterns = [
        // String literals
        new RegExp(`['"]${oldName}['"]`, 'g'),
        // SQL FROM/JOIN
        new RegExp(`FROM\\s+${oldName}\\b`, 'gi'),
        new RegExp(`JOIN\\s+${oldName}\\b`, 'gi'),
        new RegExp(`INTO\\s+${oldName}\\b`, 'gi'),
        new RegExp(`UPDATE\\s+${oldName}\\b`, 'gi'),
        new RegExp(`DELETE\\s+FROM\\s+${oldName}\\b`, 'gi'),
        // Object keys
        new RegExp(`old:\\s*['"]${oldName}['"]`, 'gi'),
        new RegExp(`new:\\s*['"]${oldName}['"]`, 'gi'),
        // Table name assignments
        new RegExp(`table_name\\s*[:=]\\s*['"]${oldName}['"]`, 'gi'),
        new RegExp(`table:\\s*['"]${oldName}['"]`, 'gi'),
      ];
      
      for (const pattern of patterns) {
        if (pattern.test(content)) {
          if (pattern.source.includes('FROM') || pattern.source.includes('JOIN') || pattern.source.includes('INTO') || pattern.source.includes('UPDATE') || pattern.source.includes('DELETE')) {
            content = content.replace(new RegExp(`FROM\\s+${oldName}\\b`, 'gi'), `FROM ${newName}`);
            content = content.replace(new RegExp(`JOIN\\s+${oldName}\\b`, 'gi'), `JOIN ${newName}`);
            content = content.replace(new RegExp(`INTO\\s+${oldName}\\b`, 'gi'), `INTO ${newName}`);
            content = content.replace(new RegExp(`UPDATE\\s+${oldName}\\b`, 'gi'), `UPDATE ${newName}`);
            content = content.replace(new RegExp(`DELETE\\s+FROM\\s+${oldName}\\b`, 'gi'), `DELETE FROM ${newName}`);
          } else {
            content = content.replace(pattern, (match) => {
              return match.replace(oldName, newName);
            });
          }
          updated = true;
        }
      }
    }
    
    if (updated) {
      fs.writeFileSync(filePath, content, 'utf8');
      return true;
    }
    return false;
  } catch (error) {
    console.error(`Error updating ${filePath}:`, error.message);
    return false;
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  let updatedCount = 0;
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      if (!['node_modules', '.git', '.next', 'dist', 'build'].includes(file)) {
        updatedCount += walkDir(filePath);
      }
    } else if (file.endsWith('.js') || file.endsWith('.ts')) {
      if (updateFile(filePath)) {
        console.log(`✅ Updated: ${filePath}`);
        updatedCount++;
      }
    }
  }
  
  return updatedCount;
}

// Update all script files
const scriptsDir = path.join(process.cwd(), 'scripts');
console.log('🔄 Updating all script files...\n');

const updated = walkDir(scriptsDir);

console.log(`\n✅ Updated ${updated} script file(s)`);

