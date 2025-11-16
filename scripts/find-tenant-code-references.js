#!/usr/bin/env node

/**
 * Find Tenant App Code References
 * 
 * This script helps identify where in the Tenant App codebase
 * we need to update references to is_deleted and modified_by.
 * 
 * Usage: Run this in the Tenant App repository root directory.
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

// Patterns to search for
const patterns = {
  is_deleted: [
    /is_deleted\s*=\s*false/gi,
    /is_deleted\s*=\s*true/gi,
    /is_deleted\s*===\s*false/gi,
    /is_deleted\s*===\s*true/gi,
    /is_deleted\s*!==\s*false/gi,
    /is_deleted\s*!==\s*true/gi,
    /\.is_deleted/gi,
    /['"]is_deleted['"]/gi,
    /is_deleted:/gi,
    /WHERE\s+is_deleted/gi,
    /where\s+is_deleted/gi,
    /filter.*is_deleted/gi,
    /is_deleted\s*:/gi
  ],
  modified_by: [
    /\.modified_by/gi,
    /['"]modified_by['"]/gi,
    /modified_by:/gi,
    /modified_by\s*=/gi,
    /modified_by\s*:/gi,
    /modifiedBy/gi,
    /modified_by/gi
  ]
};

// File extensions to search
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.sql'];

// Directories to ignore
const ignoreDirs = [
  'node_modules',
  '.git',
  '.next',
  'dist',
  'build',
  '.cache',
  'coverage',
  '.vscode',
  '.idea'
];

function shouldIgnoreDir(dirName) {
  return ignoreDirs.some(ignore => dirName.includes(ignore));
}

function getAllFiles(dirPath, fileList = []) {
  const files = fs.readdirSync(dirPath);

  files.forEach(file => {
    const filePath = path.join(dirPath, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      if (!shouldIgnoreDir(file)) {
        getAllFiles(filePath, fileList);
      }
    } else {
      const ext = path.extname(file);
      if (extensions.includes(ext)) {
        fileList.push(filePath);
      }
    }
  });

  return fileList;
}

function findMatches(content, patterns, filePath) {
  const matches = [];
  const lines = content.split('\n');

  patterns.forEach(pattern => {
    lines.forEach((line, index) => {
      const match = line.match(pattern);
      if (match) {
        matches.push({
          line: index + 1,
          content: line.trim(),
          pattern: pattern.toString()
        });
      }
    });
  });

  return matches;
}

function analyzeFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const results = {
      is_deleted: findMatches(content, patterns.is_deleted, filePath),
      modified_by: findMatches(content, patterns.modified_by, filePath)
    };

    return results;
  } catch (error) {
    return null;
  }
}

function main() {
  console.log(`\n${colors.cyan}🔍 Finding Tenant App Code References...${colors.reset}\n`);

  const rootDir = process.cwd();
  console.log(`${colors.blue}Searching in: ${rootDir}${colors.reset}\n`);

  const files = getAllFiles(rootDir);
  console.log(`${colors.blue}Found ${files.length} files to analyze${colors.reset}\n`);

  const results = {
    is_deleted: [],
    modified_by: []
  };

  files.forEach(file => {
    const fileResults = analyzeFile(file);
    if (fileResults) {
      if (fileResults.is_deleted.length > 0) {
        results.is_deleted.push({
          file: path.relative(rootDir, file),
          matches: fileResults.is_deleted
        });
      }
      if (fileResults.modified_by.length > 0) {
        results.modified_by.push({
          file: path.relative(rootDir, file),
          matches: fileResults.modified_by
        });
      }
    }
  });

  // Report results
  console.log(`${colors.yellow}═══════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.yellow}  CODE REFERENCE ANALYSIS RESULTS${colors.reset}`);
  console.log(`${colors.yellow}═══════════════════════════════════════════════════════${colors.reset}\n`);

  // is_deleted references
  if (results.is_deleted.length > 0) {
    console.log(`${colors.red}✗${colors.reset} Found ${results.is_deleted.length} files with 'is_deleted' references:\n`);
    results.is_deleted.forEach(({ file, matches }) => {
      console.log(`${colors.cyan}  📄 ${file}${colors.reset}`);
      matches.forEach(match => {
        console.log(`     Line ${match.line}: ${match.content.substring(0, 80)}${match.content.length > 80 ? '...' : ''}`);
      });
      console.log('');
    });
  } else {
    console.log(`${colors.green}✓${colors.reset} No 'is_deleted' references found\n`);
  }

  // modified_by references
  if (results.modified_by.length > 0) {
    console.log(`${colors.red}✗${colors.reset} Found ${results.modified_by.length} files with 'modified_by' references:\n`);
    results.modified_by.forEach(({ file, matches }) => {
      console.log(`${colors.cyan}  📄 ${file}${colors.reset}`);
      matches.forEach(match => {
        console.log(`     Line ${match.line}: ${match.content.substring(0, 80)}${match.content.length > 80 ? '...' : ''}`);
      });
      console.log('');
    });
  } else {
    console.log(`${colors.green}✓${colors.reset} No 'modified_by' references found\n`);
  }

  // Summary
  const totalFiles = results.is_deleted.length + results.modified_by.length;
  if (totalFiles > 0) {
    console.log(`${colors.yellow}═══════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.yellow}  SUMMARY${colors.reset}`);
    console.log(`${colors.yellow}═══════════════════════════════════════════════════════${colors.reset}\n`);
    console.log(`${colors.yellow}⚠️  ${totalFiles} files need to be updated:${colors.reset}`);
    console.log(`   - ${results.is_deleted.length} files with 'is_deleted' references`);
    console.log(`   - ${results.modified_by.length} files with 'modified_by' references\n`);
    console.log(`${colors.cyan}Next Steps:${colors.reset}`);
    console.log(`   1. Review each file listed above`);
    console.log(`   2. Update queries: is_deleted = FALSE → deleted_at IS NULL`);
    console.log(`   3. Update queries: is_deleted = TRUE → deleted_at IS NOT NULL`);
    console.log(`   4. Update references: modified_by → updated_by`);
    console.log(`   5. Update TypeScript types/interfaces\n`);
  } else {
    console.log(`${colors.green}✅ No code references found!${colors.reset}`);
    console.log(`${colors.blue}Either the code is already updated, or this is not the Tenant App repository.${colors.reset}\n`);
  }

  // Save results to file
  const outputFile = path.join(rootDir, 'code-update-report.json');
  fs.writeFileSync(outputFile, JSON.stringify(results, null, 2));
  console.log(`${colors.blue}📄 Detailed report saved to: ${outputFile}${colors.reset}\n`);
}

main();

