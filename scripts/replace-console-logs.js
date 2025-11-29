/**
 * Script to replace console.log statements with logger
 * 
 * Usage: node scripts/replace-console-logs.js
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

const CONSOLE_METHODS = ['log', 'error', 'warn', 'info', 'debug'];

function replaceConsoleLogs(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let updated = false;
  let replacements = 0;

  // Check if file already imports logger
  const hasLoggerImport = content.includes("from '@/lib/api/logger'") || 
                         content.includes('from "@/lib/api/logger"');

  // Add logger import if needed
  if (!hasLoggerImport && (content.includes('console.') || content.includes('console['))) {
    // Find the last import statement
    const importRegex = /^import\s+.*$/gm;
    const imports = content.match(importRegex) || [];
    
    if (imports.length > 0) {
      const lastImport = imports[imports.length - 1];
      const lastImportIndex = content.lastIndexOf(lastImport);
      const insertIndex = lastImportIndex + lastImport.length;
      
      content = content.slice(0, insertIndex) + 
                "\nimport { logger } from '@/lib/api/logger';" + 
                content.slice(insertIndex);
      updated = true;
    } else {
      // No imports, add at the top
      content = "import { logger } from '@/lib/api/logger';\n" + content;
      updated = true;
    }
  }

  // Replace console.log, console.error, etc.
  for (const method of CONSOLE_METHODS) {
    // Pattern 1: console.method('message')
    const pattern1 = new RegExp(`console\\.${method}\\(([^)]+)\\)`, 'g');
    if (pattern1.test(content)) {
      content = content.replace(pattern1, (match, args) => {
        replacements++;
        // Check if it's just a string message
        if (args.trim().startsWith("'") || args.trim().startsWith('"')) {
          return `logger.${method}(${args})`;
        }
        // If it has multiple arguments, use context
        const parts = args.split(',').map(p => p.trim());
        if (parts.length === 1) {
          return `logger.${method}(${args})`;
        } else {
          // First arg is message, rest is context
          const message = parts[0];
          const context = parts.slice(1).join(', ');
          return `logger.${method}(${message}, { ${context} })`;
        }
      });
      updated = true;
    }

    // Pattern 2: console['method']('message')
    const pattern2 = new RegExp(`console\\['${method}'\\]\\(([^)]+)\\)`, 'g');
    if (pattern2.test(content)) {
      content = content.replace(pattern2, (match, args) => {
        replacements++;
        return `logger.${method}(${args})`;
      });
      updated = true;
    }
  }

  if (updated) {
    fs.writeFileSync(filePath, content, 'utf8');
    return replacements;
  }

  return 0;
}

async function processFiles() {
  const files = await glob('app/api/**/*.ts', {
    ignore: ['**/node_modules/**', '**/.next/**', '**/route.example.ts'],
  });

  console.log(`\n🔄 Processing ${files.length} API route files...\n`);

  let totalReplacements = 0;
  let filesUpdated = 0;

  for (const file of files) {
    try {
      const replacements = replaceConsoleLogs(file);
      if (replacements > 0) {
        console.log(`✅ ${file} - ${replacements} replacement(s)`);
        totalReplacements += replacements;
        filesUpdated++;
      }
    } catch (error) {
      console.error(`❌ Error processing ${file}:`, error.message);
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   Files updated: ${filesUpdated}`);
  console.log(`   Total replacements: ${totalReplacements}`);
  console.log(`\n✅ Done!`);
}

processFiles().catch(console.error);

