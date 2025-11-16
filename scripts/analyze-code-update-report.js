#!/usr/bin/env node

/**
 * Analyze Code Update Report
 * 
 * Reads the code-update-report.json file and categorizes files into:
 * - Migration files (should NOT be updated)
 * - Schema definition files (SHOULD be updated)
 * - Application code files (SHOULD be updated)
 * 
 * Usage: node scripts/analyze-code-update-report.js [path-to-report.json]
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m'
};

function isMigrationFile(filePath, content = null) {
  const migrationIndicators = [
    /migration/i,
    /migrate/i,
    /008_standardize/i,
    /007_add_missing/i,
    /006_create_missing/i,
    /005_fix_redundant/i,
    /004_saas_admin_schema_improved/i
  ];

  // Check filename
  if (migrationIndicators.some(pattern => pattern.test(filePath))) {
    return true;
  }

  // Check content if provided
  if (content) {
    const contentIndicators = [
      /ALTER TABLE.*DROP COLUMN/i,
      /ALTER TABLE.*RENAME COLUMN/i,
      /Remove is_deleted/i,
      /Rename modified_by/i,
      /BEGIN\s*;/i,
      /COMMIT\s*;/i,
      /Migration:\s*\d+/i
    ];
    if (contentIndicators.some(pattern => pattern.test(content))) {
      return true;
    }
  }

  return false;
}

function isSchemaDefinitionFile(filePath, content = null) {
  const schemaIndicators = [
    /schema.*final/i,
    /schema.*definition/i,
    /_FINAL\.sql/i,
    /operations\/database/i,
    /schema\/.*\.sql/i,
    /database\/.*schema/i
  ];

  // Check filename
  if (schemaIndicators.some(pattern => pattern.test(filePath))) {
    return true;
  }

  // Check content if provided
  if (content) {
    const contentIndicators = [
      /CREATE TABLE.*is_deleted/i,
      /CREATE TABLE.*modified_by/i,
      /^--\s*Schema Definition/i,
      /^--\s*Final Schema/i
    ];
    if (contentIndicators.some(pattern => pattern.test(content))) {
      return true;
    }
  }

  return false;
}

function isApplicationCodeFile(filePath) {
  const appCodeExtensions = ['.ts', '.tsx', '.js', '.jsx'];
  const appCodeIndicators = [
    /app\//i,
    /src\//i,
    /components\//i,
    /api\//i,
    /lib\//i,
    /utils\//i,
    /hooks\//i
  ];

  const ext = path.extname(filePath);
  if (appCodeExtensions.includes(ext)) {
    return true;
  }

  if (appCodeIndicators.some(pattern => pattern.test(filePath))) {
    return true;
  }

  return false;
}

function categorizeFile(filePath, rootDir = process.cwd()) {
  const fullPath = path.isAbsolute(filePath) ? filePath : path.join(rootDir, filePath);
  const relativePath = path.relative(rootDir, fullPath);

  let content = null;
  try {
    if (fs.existsSync(fullPath)) {
      content = fs.readFileSync(fullPath, 'utf8');
    }
  } catch (error) {
    // Can't read file, will categorize based on path only
  }

  if (isMigrationFile(relativePath, content)) {
    return {
      file: relativePath,
      category: 'migration',
      action: 'leave_alone',
      reason: 'Migration file - documents the migration process',
      priority: 'low'
    };
  }

  if (isSchemaDefinitionFile(relativePath, content)) {
    return {
      file: relativePath,
      category: 'schema_definition',
      action: 'update',
      reason: 'Schema definition file - should use new column names',
      priority: 'high',
      updateMethod: 'automated'
    };
  }

  if (isApplicationCodeFile(relativePath)) {
    return {
      file: relativePath,
      category: 'application_code',
      action: 'update',
      reason: 'Application code - must use new column names',
      priority: 'high',
      updateMethod: 'manual'
    };
  }

  // Default: unknown, needs manual review
  return {
    file: relativePath,
    category: 'unknown',
    action: 'review',
    reason: 'File type unclear - needs manual review',
    priority: 'medium',
    updateMethod: 'manual'
  };
}

function main() {
  const reportPath = process.argv[2] || path.join(process.cwd(), 'code-update-report.json');

  console.log(`\n${colors.cyan}🔍 Analyzing Code Update Report...${colors.reset}\n`);

  if (!fs.existsSync(reportPath)) {
    console.error(`${colors.red}✗ Error: Report file not found: ${reportPath}${colors.reset}\n`);
    console.log(`${colors.blue}Usage: node scripts/analyze-code-update-report.js [path-to-report.json]${colors.reset}\n`);
    console.log(`${colors.cyan}Default: Looks for code-update-report.json in current directory${colors.reset}\n`);
    process.exit(1);
  }

  let report;
  try {
    report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  } catch (error) {
    console.error(`${colors.red}✗ Error reading report file: ${error.message}${colors.reset}\n`);
    process.exit(1);
  }

  const rootDir = path.dirname(reportPath);
  const categorized = {
    migration: [],
    schema_definition: [],
    application_code: [],
    unknown: []
  };

  // Categorize is_deleted files
  if (report.is_deleted && Array.isArray(report.is_deleted)) {
    report.is_deleted.forEach(({ file }) => {
      const category = categorizeFile(file, rootDir);
      categorized[category.category].push(category);
    });
  }

  // Categorize modified_by files
  if (report.modified_by && Array.isArray(report.modified_by)) {
    report.modified_by.forEach(({ file }) => {
      const category = categorizeFile(file, rootDir);
      // Avoid duplicates
      if (!categorized[category.category].some(c => c.file === category.file)) {
        categorized[category.category].push(category);
      }
    });
  }

  // Display results
  console.log(`${colors.yellow}═══════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.yellow}  FILE CATEGORIZATION RESULTS${colors.reset}`);
  console.log(`${colors.yellow}═══════════════════════════════════════════════════════${colors.reset}\n`);

  // Migration files (leave alone)
  if (categorized.migration.length > 0) {
    console.log(`${colors.green}✅ MIGRATION FILES (${categorized.migration.length}) - Leave Alone${colors.reset}`);
    console.log(`${colors.blue}   These files document the migration process and should NOT be updated.${colors.reset}\n`);
    categorized.migration.forEach(({ file, reason }) => {
      console.log(`   ${colors.cyan}📄 ${file}${colors.reset}`);
      console.log(`      ${colors.green}→ ${reason}${colors.reset}\n`);
    });
  }

  // Schema definition files (update)
  if (categorized.schema_definition.length > 0) {
    console.log(`${colors.yellow}⚠️  SCHEMA DEFINITION FILES (${categorized.schema_definition.length}) - Update Needed${colors.reset}`);
    console.log(`${colors.blue}   These files define the database schema and should use new column names.${colors.reset}\n`);
    categorized.schema_definition.forEach(({ file, reason, updateMethod }) => {
      console.log(`   ${colors.cyan}📄 ${file}${colors.reset}`);
      console.log(`      ${colors.yellow}→ ${reason}${colors.reset}`);
      console.log(`      ${colors.magenta}→ Update method: ${updateMethod}${colors.reset}`);
      console.log(`      ${colors.blue}→ Command: node scripts/update-schema-definition-files.js "${file}"${colors.reset}\n`);
    });
  }

  // Application code files (update)
  if (categorized.application_code.length > 0) {
    console.log(`${colors.yellow}⚠️  APPLICATION CODE FILES (${categorized.application_code.length}) - Update Needed${colors.reset}`);
    console.log(`${colors.blue}   These files contain application code and must use new column names.${colors.reset}\n`);
    categorized.application_code.forEach(({ file, reason }) => {
      console.log(`   ${colors.cyan}📄 ${file}${colors.reset}`);
      console.log(`      ${colors.yellow}→ ${reason}${colors.reset}`);
      console.log(`      ${colors.magenta}→ Follow: docs/APPLICATION_CODE_UPDATE_GUIDE.md${colors.reset}\n`);
    });
  }

  // Unknown files (review)
  if (categorized.unknown.length > 0) {
    console.log(`${colors.red}❓ UNKNOWN FILES (${categorized.unknown.length}) - Manual Review Needed${colors.reset}`);
    console.log(`${colors.blue}   These files need manual review to determine if they should be updated.${colors.reset}\n`);
    categorized.unknown.forEach(({ file, reason }) => {
      console.log(`   ${colors.cyan}📄 ${file}${colors.reset}`);
      console.log(`      ${colors.red}→ ${reason}${colors.reset}\n`);
    });
  }

  // Summary
  console.log(`${colors.yellow}═══════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.yellow}  SUMMARY${colors.reset}`);
  console.log(`${colors.yellow}═══════════════════════════════════════════════════════${colors.reset}\n`);

  const totalFiles = categorized.migration.length + 
                     categorized.schema_definition.length + 
                     categorized.application_code.length + 
                     categorized.unknown.length;

  console.log(`${colors.blue}Total files analyzed: ${totalFiles}${colors.reset}`);
  console.log(`   ${colors.green}✅ Leave alone: ${categorized.migration.length} (migration files)${colors.reset}`);
  console.log(`   ${colors.yellow}⚠️  Update needed: ${categorized.schema_definition.length + categorized.application_code.length}${colors.reset}`);
  console.log(`      - Schema definitions: ${categorized.schema_definition.length}${colors.reset}`);
  console.log(`      - Application code: ${categorized.application_code.length}${colors.reset}`);
  console.log(`   ${colors.red}❓ Review needed: ${categorized.unknown.length}${colors.reset}\n`);

  // Action plan
  if (categorized.schema_definition.length > 0 || categorized.application_code.length > 0) {
    console.log(`${colors.cyan}📋 ACTION PLAN:${colors.reset}\n`);

    if (categorized.schema_definition.length > 0) {
      console.log(`${colors.yellow}1. Update Schema Definition Files:${colors.reset}`);
      categorized.schema_definition.forEach(({ file }) => {
        console.log(`   ${colors.blue}node scripts/update-schema-definition-files.js "${file}"${colors.reset}`);
      });
      console.log('');
    }

    if (categorized.application_code.length > 0) {
      console.log(`${colors.yellow}2. Update Application Code Files:${colors.reset}`);
      console.log(`   ${colors.blue}Follow: docs/APPLICATION_CODE_UPDATE_GUIDE.md${colors.reset}`);
      console.log(`   ${colors.blue}Files to update: ${categorized.application_code.length}${colors.reset}\n`);
    }
  }

  // Save categorized report
  const outputPath = path.join(rootDir, 'code-update-categorized.json');
  fs.writeFileSync(outputPath, JSON.stringify({
    summary: {
      total: totalFiles,
      migration: categorized.migration.length,
      schema_definition: categorized.schema_definition.length,
      application_code: categorized.application_code.length,
      unknown: categorized.unknown.length
    },
    files: {
      migration: categorized.migration,
      schema_definition: categorized.schema_definition,
      application_code: categorized.application_code,
      unknown: categorized.unknown
    }
  }, null, 2));

  console.log(`${colors.green}✅ Categorized report saved to: ${outputPath}${colors.reset}\n`);
}

main();

