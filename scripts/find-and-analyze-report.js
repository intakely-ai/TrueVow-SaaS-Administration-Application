#!/usr/bin/env node

/**
 * Find and Analyze Code Update Report
 * 
 * Searches for code-update-report.json in common locations and runs the analyzer.
 * 
 * Usage: node scripts/find-and-analyze-report.js [search-directory]
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

function findReportFile(searchDir = process.cwd()) {
  const possibleNames = [
    'code-update-report.json',
    'code_update_report.json',
    'codeUpdateReport.json'
  ];

  const searchPaths = [
    searchDir,
    path.join(searchDir, '..'),
    path.join(searchDir, '../..'),
    path.join(process.cwd(), '..'),
    path.join(process.cwd(), '../..')
  ];

  // Also check current directory and parent directories
  let current = searchDir;
  for (let i = 0; i < 5; i++) {
    searchPaths.push(current);
    current = path.dirname(current);
  }

  for (const searchPath of searchPaths) {
    for (const fileName of possibleNames) {
      const filePath = path.join(searchPath, fileName);
      if (fs.existsSync(filePath)) {
        return filePath;
      }
    }
  }

  return null;
}

function main() {
  const searchDir = process.argv[2] || process.cwd();

  console.log(`\n${colors.cyan}🔍 Searching for code-update-report.json...${colors.reset}\n`);

  const reportPath = findReportFile(searchDir);

  if (!reportPath) {
    console.error(`${colors.red}✗ Error: Could not find code-update-report.json${colors.reset}\n`);
    console.log(`${colors.yellow}Please provide the path to the report file:${colors.reset}\n`);
    console.log(`${colors.blue}Usage: node scripts/find-and-analyze-report.js [path-to-report.json]${colors.reset}\n`);
    console.log(`${colors.cyan}Or run the find-tenant-code-refs script first to generate the report:${colors.reset}`);
    console.log(`  ${colors.blue}npm run find-tenant-code-refs${colors.reset}\n`);
    process.exit(1);
  }

  const absolutePath = path.resolve(reportPath);
  console.log(`${colors.green}✓ Found: ${absolutePath}${colors.reset}\n`);

  console.log(`${colors.cyan}Running analyzer...${colors.reset}\n`);

  try {
    // Run the analyzer script with the found report path
    const analyzerScript = path.join(__dirname, 'analyze-code-update-report.js');
    execSync(`node "${analyzerScript}" "${absolutePath}"`, {
      stdio: 'inherit',
      cwd: path.dirname(absolutePath)
    });
  } catch (error) {
    console.error(`\n${colors.red}✗ Error running analyzer: ${error.message}${colors.reset}\n`);
    process.exit(1);
  }
}

main();

