/**
 * Fix Table References in Codebase
 * 
 * Updates all code references to use new table names
 */

const fs = require('fs')
const path = require('path')
const { glob } = require('glob')

// Table name mappings (old → new)
const TABLE_MAPPINGS = {
  'sales_leads': 'sales_leads',
  'appointments': 'tenant_appointments',
  'system_tasks': 'system_tasks',
  'pricing_subscriptions': 'pricing_subscriptions',
  'system_timesheet_entries': 'system_timesheet_entries',
  'billing_usage_events': 'billing_usage_events',
  'module_llm_config': 'system_module_llm_config',
  'module_llm_responses': 'system_module_llm_responses',
  'security_llm_threat_events': 'system_security_llm_threat_events',
  'security_llm_rate_limit_violations': 'system_security_llm_rate_limit_violations',
  'security_llm_input_logs': 'system_security_llm_input_logs',
  'security_llm_output_logs': 'system_security_llm_output_logs',
  'security_llm_guardrail_rules': 'system_security_llm_guardrail_rules',
  'security_llm_rate_limits': 'system_security_llm_rate_limits',
  'security_llm_audit_trail': 'system_security_llm_audit_trail',
  'security_prompt_injection_patterns': 'system_security_prompt_injection_patterns',
  'security_anomaly_events': 'system_security_anomaly_events',
  'security_approval_requests': 'system_security_approval_requests',
  'security_data_access_rules': 'system_security_data_access_rules',
  'security_data_exports': 'system_security_data_exports',
  'security_data_modifications': 'system_security_data_modifications',
  'security_user_activity_logs': 'system_security_user_activity_logs',
  'security_user_sessions': 'system_security_user_sessions'
}

// Patterns to search for
const PATTERNS = [
  /\.from\(['"]([^'"]+)['"]\)/g,  // .from('table_name')
  /FROM\s+([a-z_]+)/gi,             // FROM table_name
  /JOIN\s+([a-z_]+)/gi,             // JOIN table_name
  /UPDATE\s+([a-z_]+)/gi,           // UPDATE table_name
  /INSERT\s+INTO\s+([a-z_]+)/gi,    // INSERT INTO table_name
  /DELETE\s+FROM\s+([a-z_]+)/gi,    // DELETE FROM table_name
  /table_name\s*[:=]\s*['"]([^'"]+)['"]/g,  // table_name: 'table_name'
  /table:\s*['"]([^'"]+)['"]/g      // table: 'table_name'
]

async function fixTableReferences() {
  const filesToCheck = [
    'app/**/*.{ts,tsx,js,jsx}',
    'lib/**/*.{ts,tsx,js,jsx}',
    'components/**/*.{ts,tsx,js,jsx}'
  ]
  
  const allFiles = []
  for (const pattern of filesToCheck) {
    const files = await glob(pattern, { ignore: ['**/node_modules/**', '**/.next/**'] })
    allFiles.push(...files)
  }
  
  console.log(`\n🔍 Scanning ${allFiles.length} files...\n`)
  
  let totalReplacements = 0
  const fileChanges = []
  
  for (const filePath of allFiles) {
    try {
      const content = fs.readFileSync(filePath, 'utf8')
      let newContent = content
      let fileReplacements = 0
      
      // Check each table mapping
      for (const [oldTable, newTable] of Object.entries(TABLE_MAPPINGS)) {
        // Replace in .from() calls
        newContent = newContent.replace(
          new RegExp(`\\.from\\(['"]${oldTable}['"]\\)`, 'g'),
          `.from('${newTable}')`
        )
        
        // Replace in SQL strings
        newContent = newContent.replace(
          new RegExp(`FROM\\s+${oldTable}\\b`, 'gi'),
          `FROM ${newTable}`
        )
        
        newContent = newContent.replace(
          new RegExp(`JOIN\\s+${oldTable}\\b`, 'gi'),
          `JOIN ${newTable}`
        )
        
        newContent = newContent.replace(
          new RegExp(`UPDATE\\s+${oldTable}\\b`, 'gi'),
          `UPDATE ${newTable}`
        )
        
        newContent = newContent.replace(
          new RegExp(`INSERT\\s+INTO\\s+${oldTable}\\b`, 'gi'),
          `INSERT INTO ${newTable}`
        )
        
        newContent = newContent.replace(
          new RegExp(`DELETE\\s+FROM\\s+${oldTable}\\b`, 'gi'),
          `DELETE FROM ${newTable}`
        )
        
        // Count replacements
        const matches = (content.match(new RegExp(oldTable, 'g')) || []).length
        const newMatches = (newContent.match(new RegExp(newTable, 'g')) || []).length
        if (matches > 0 && newContent !== content) {
          fileReplacements += matches
        }
      }
      
      if (newContent !== content) {
        fs.writeFileSync(filePath, newContent, 'utf8')
        fileChanges.push({ file: filePath, replacements: fileReplacements })
        totalReplacements += fileReplacements
        console.log(`✅ Updated: ${filePath} (${fileReplacements} replacements)`)
      }
    } catch (error) {
      console.error(`❌ Error processing ${filePath}:`, error.message)
    }
  }
  
  console.log(`\n📊 Summary:`)
  console.log(`   Files updated: ${fileChanges.length}`)
  console.log(`   Total replacements: ${totalReplacements}`)
  
  return { fileChanges, totalReplacements }
}

fixTableReferences()
  .then(() => {
    console.log('\n✅ Table reference fixes complete!')
    process.exit(0)
  })
  .catch(error => {
    console.error('Error:', error.message)
    process.exit(1)
  })


