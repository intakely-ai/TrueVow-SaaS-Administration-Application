const fs = require('fs');
const path = require('path');

// All table renames that were done
const tableRenames = {
  // Core tables
  'core_addresses': 'core_addresses',
  'core_contacts': 'core_contacts',
  'core_users': 'core_users',
  'core_tenants': 'core_tenants',
  'core_user_roles': 'core_user_roles',
  'core_contact_tags': 'core_contact_tags',
  
  // System tables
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
  
  // Integration tables
  'integration_api_keys': 'integration_api_keys',
  'integration_email_providers': 'integration_email_providers',
  'integration_webhooks': 'integration_webhooks',
  'integration_webhook_logs': 'integration_webhook_logs',
  'integration_catalog': 'integration_catalog',
  
  // Billing tables
  'billing_invoices': 'billing_invoices',
  'billing_payment_methods': 'billing_payment_methods',
  'billing_transactions': 'billing_transactions',
  'billing_usage_events': 'billing_usage_events',
  
  // Pricing tables
  'pricing_subscriptions': 'pricing_subscriptions',
  'pricing_discount_codes': 'pricing_discount_codes',
  
  // Sales tables
  'sales_leads': 'sales_leads',
  'sales_partners': 'sales_partners',
  'sales_territories': 'sales_territories',
  
  // Config tables
  'config_custom_fields': 'config_custom_fields',
  'config_custom_field_values': 'config_custom_field_values',
  'config_feature_flags': 'config_feature_flags',
  
  // Analytics tables
  'analytics_platform': 'analytics_platform',
  
  // Tenant tables
  'tenant_customer_success_metrics': 'tenant_customer_success_metrics',
};

function findReferences(dir, extensions = ['.ts', '.tsx', '.js', '.jsx']) {
  const results = [];
  
  function walkDir(currentPath) {
    const files = fs.readdirSync(currentPath);
    
    for (const file of files) {
      const filePath = path.join(currentPath, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory()) {
        // Skip node_modules, .git, .next, etc.
        if (!['node_modules', '.git', '.next', 'dist', 'build'].includes(file)) {
          walkDir(filePath);
        }
      } else if (extensions.some(ext => file.endsWith(ext))) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        for (const [oldName, newName] of Object.entries(tableRenames)) {
          // Check for various patterns
          const patterns = [
            new RegExp(`['"]${oldName}['"]`, 'g'),
            new RegExp(`FROM\\s+${oldName}\\b`, 'gi'),
            new RegExp(`JOIN\\s+${oldName}\\b`, 'gi'),
            new RegExp(`INTO\\s+${oldName}\\b`, 'gi'),
            new RegExp(`UPDATE\\s+${oldName}\\b`, 'gi'),
            new RegExp(`DELETE\\s+FROM\\s+${oldName}\\b`, 'gi'),
            new RegExp(`table_name\\s*[:=]\\s*['"]${oldName}['"]`, 'gi'),
            new RegExp(`table:\\s*['"]${oldName}['"]`, 'gi'),
          ];
          
          for (const pattern of patterns) {
            if (pattern.test(content)) {
              results.push({
                file: filePath,
                oldName,
                newName,
                matches: content.match(pattern)?.length || 0,
              });
              break; // Only count once per file per table
            }
          }
        }
      }
    }
  }
  
  walkDir(dir);
  return results;
}

// Find all references
const results = findReferences(process.cwd());

// Group by file
const byFile = {};
for (const result of results) {
  if (!byFile[result.file]) {
    byFile[result.file] = [];
  }
  byFile[result.file].push(result);
}

// Print summary
console.log('📊 Table Reference Search Results\n');
console.log(`Total files with references: ${Object.keys(byFile).length}\n`);

// Group by old table name
const byTable = {};
for (const result of results) {
  if (!byTable[result.oldName]) {
    byTable[result.oldName] = [];
  }
  byTable[result.oldName].push(result.file);
}

console.log('📋 References by Table:\n');
for (const [oldName, newName] of Object.entries(tableRenames)) {
  const files = byTable[oldName] || [];
  if (files.length > 0) {
    console.log(`${oldName} → ${newName}: ${files.length} file(s)`);
    files.forEach(file => console.log(`  - ${file}`));
    console.log('');
  }
}

// Save to file
const report = {
  summary: {
    totalFiles: Object.keys(byFile).length,
    totalReferences: results.length,
  },
  byFile,
  byTable,
};

fs.writeFileSync(
  'docs/TABLE_REFERENCES_TO_UPDATE.json',
  JSON.stringify(report, null, 2)
);

console.log('✅ Report saved to docs/TABLE_REFERENCES_TO_UPDATE.json');

