#!/usr/bin/env node

/**
 * Update Schema Definition Files
 * 
 * This script helps update schema definition files (not migration files)
 * to use deleted_at and updated_by instead of is_deleted and modified_by.
 * 
 * Usage: node scripts/update-schema-definition-files.js <file-path>
 * 
 * Example: node scripts/update-schema-definition-files.js operations/database/saas_admin_schema_FINAL.sql
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

function isMigrationFile(content) {
  // Check if this is a migration file (should not be updated)
  const migrationIndicators = [
    /ALTER TABLE.*DROP COLUMN/i,
    /ALTER TABLE.*RENAME COLUMN/i,
    /Remove is_deleted/i,
    /Rename modified_by/i,
    /BEGIN\s*;/i,
    /COMMIT\s*;/i
  ];

  return migrationIndicators.some(pattern => pattern.test(content));
}

function updateSchemaFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');

    // Check if this is a migration file
    if (isMigrationFile(content)) {
      console.log(`${colors.yellow}⚠️  ${filePath} appears to be a migration file.${colors.reset}`);
      console.log(`${colors.yellow}   Migration files should NOT be updated (they document the migration process).${colors.reset}\n`);
      return false;
    }

    let updated = false;
    let newContent = content;

    // Track changes
    const changes = [];

    // 1. Update is_deleted column definitions
    const isDeletedPattern = /is_deleted\s+BOOLEAN(\s+DEFAULT\s+FALSE)?/gi;
    if (isDeletedPattern.test(newContent)) {
      newContent = newContent.replace(
        /is_deleted\s+BOOLEAN(\s+DEFAULT\s+FALSE)?/gi,
        'deleted_at TIMESTAMPTZ'
      );
      changes.push('Updated is_deleted BOOLEAN → deleted_at TIMESTAMPTZ');
      updated = true;
    }

    // 2. Update modified_by column definitions
    const modifiedByPattern = /modified_by\s+UUID/gi;
    if (modifiedByPattern.test(newContent)) {
      newContent = newContent.replace(
        /modified_by\s+UUID/gi,
        'updated_by UUID'
      );
      changes.push('Updated modified_by UUID → updated_by UUID');
      updated = true;
    }

    // 3. Update indexes on is_deleted
    const indexPattern = /CREATE\s+(?:UNIQUE\s+)?INDEX.*is_deleted/gi;
    if (indexPattern.test(newContent)) {
      newContent = newContent.replace(
        /CREATE\s+(?:UNIQUE\s+)?INDEX\s+(\w+)\s+ON\s+(\w+)\s*\(is_deleted\)/gi,
        'CREATE INDEX $1 ON $2(deleted_at) WHERE deleted_at IS NOT NULL'
      );
      changes.push('Updated indexes on is_deleted → deleted_at');
      updated = true;
    }

    // 4. Update CHECK constraints
    const checkPattern = /CHECK\s*\(.*is_deleted/gi;
    if (checkPattern.test(newContent)) {
      newContent = newContent.replace(
        /CHECK\s*\(.*is_deleted[^)]*\)/gi,
        '-- Removed CHECK constraint (deleted_at can be NULL or any timestamp)'
      );
      changes.push('Removed CHECK constraints on is_deleted');
      updated = true;
    }

    // 5. Update DEFAULT values in INSERT statements (if any)
    const insertPattern = /INSERT\s+INTO.*is_deleted.*VALUES/gi;
    if (insertPattern.test(newContent)) {
      console.log(`${colors.yellow}⚠️  Found INSERT statements with is_deleted.${colors.reset}`);
      console.log(`${colors.yellow}   Please review and update manually.${colors.reset}`);
    }

    if (updated) {
      // Create backup
      const backupPath = filePath + '.backup';
      fs.writeFileSync(backupPath, content);
      console.log(`${colors.blue}📄 Backup created: ${backupPath}${colors.reset}`);

      // Write updated content
      fs.writeFileSync(filePath, newContent);
      console.log(`${colors.green}✅ Updated: ${filePath}${colors.reset}\n`);
      console.log(`${colors.cyan}Changes made:${colors.reset}`);
      changes.forEach(change => {
        console.log(`   - ${change}`);
      });
      console.log('');
      return true;
    } else {
      console.log(`${colors.blue}ℹ️  No changes needed in: ${filePath}${colors.reset}\n`);
      return false;
    }

  } catch (error) {
    console.error(`${colors.red}✗ Error processing ${filePath}: ${error.message}${colors.reset}\n`);
    return false;
  }
}

function main() {
  const filePath = process.argv[2];

  if (!filePath) {
    console.log(`${colors.red}✗ Error: Please provide a file path${colors.reset}`);
    console.log(`${colors.blue}Usage: node scripts/update-schema-definition-files.js <file-path>${colors.reset}\n`);
    console.log(`${colors.cyan}Example:${colors.reset}`);
    console.log(`  node scripts/update-schema-definition-files.js operations/database/saas_admin_schema_FINAL.sql\n`);
    process.exit(1);
  }

  if (!fs.existsSync(filePath)) {
    console.error(`${colors.red}✗ Error: File not found: ${filePath}${colors.reset}\n`);
    process.exit(1);
  }

  console.log(`\n${colors.cyan}🔧 Updating Schema Definition File...${colors.reset}\n`);
  console.log(`${colors.blue}File: ${filePath}${colors.reset}\n`);

  const success = updateSchemaFile(filePath);

  if (success) {
    console.log(`${colors.green}✅ Update complete!${colors.reset}`);
    console.log(`${colors.yellow}⚠️  Please review the changes before committing.${colors.reset}\n`);
  } else {
    console.log(`${colors.blue}ℹ️  No updates were made.${colors.reset}\n`);
  }
}

main();

