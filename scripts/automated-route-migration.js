/**
 * Automated Route Migration Script
 * 
 * Automatically migrates API routes to use new error handling, validation, and logging
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

const MIGRATION_PATTERNS = {
  // Import patterns
  addImports: (content) => {
    if (content.includes("from '@/lib/api/middleware'")) return content;
    
    const imports = [
      "import { withErrorHandler, withAuth } from '@/lib/api/middleware'",
      "import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'",
      "import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'",
      "import { logger } from '@/lib/api/logger'",
      "import { z } from 'zod'",
    ];

    // Find last import
    const importRegex = /^import\s+.*$/gm;
    const imports_found = content.match(importRegex) || [];
    
    if (imports_found.length > 0) {
      const lastImport = imports_found[imports_found.length - 1];
      const lastImportIndex = content.lastIndexOf(lastImport);
      const insertIndex = lastImportIndex + lastImport.length;
      
      const newImports = imports.filter(imp => {
        const importName = imp.match(/from\s+['"]([^'"]+)['"]/)?.[1];
        return !content.includes(`from '${importName}'`) && !content.includes(`from "${importName}"`);
      });

      if (newImports.length > 0) {
        content = content.slice(0, insertIndex) + 
                  '\n' + newImports.join('\n') + 
                  content.slice(insertIndex);
      }
    } else {
      // No imports, add at top
      content = imports.join('\n') + '\n\n' + content;
    }

    return content;
  },

  // Replace NextRequest, NextResponse imports
  fixImports: (content) => {
    // Remove NextResponse if we're using our error utilities
    if (content.includes('createSuccessResponse') || content.includes('ApiErrors')) {
      content = content.replace(/import\s+{\s*NextRequest,\s*NextResponse\s*}\s+from\s+['"]next\/server['"]/g, 
        "import { NextRequest } from 'next/server'");
    }
    return content;
  },

  // Wrap handlers with withErrorHandler and withAuth
  wrapHandlers: (content) => {
    // Pattern: export async function GET(request: NextRequest)
    const handlerPattern = /export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\s*\([^)]*\)\s*{/g;
    
    let match;
    const handlers = [];
    while ((match = handlerPattern.exec(content)) !== null) {
      handlers.push({
        method: match[1],
        index: match.index,
        fullMatch: match[0],
      });
    }

    // Replace from end to start to preserve indices
    for (let i = handlers.length - 1; i >= 0; i--) {
      const handler = handlers[i];
      const method = handler.method;
      
      // Check if already wrapped
      if (content.includes(`export const ${method} = withErrorHandler`)) {
        continue;
      }

      // Find the function body
      const startIndex = handler.index;
      let braceCount = 0;
      let inFunction = false;
      let endIndex = startIndex;

      for (let j = startIndex; j < content.length; j++) {
        if (content[j] === '{') {
          braceCount++;
          inFunction = true;
        } else if (content[j] === '}') {
          braceCount--;
          if (inFunction && braceCount === 0) {
            endIndex = j + 1;
            break;
          }
        }
      }

      const oldFunction = content.substring(startIndex, endIndex);
      
      // Extract function body (remove function declaration and closing brace)
      const bodyMatch = oldFunction.match(/\{([\s\S]*)\}/);
      if (!bodyMatch) continue;

      const functionBody = bodyMatch[1].trim();
      
      // Create new wrapped function
      const newFunction = `export const ${method} = withErrorHandler(\n  withAuth(async (request: NextRequest${method === 'PATCH' || method === 'DELETE' ? ', context?: { params: any }' : ''}) => {\n${functionBody}\n  })\n)`;

      content = content.substring(0, startIndex) + newFunction + content.substring(endIndex);
    }

    return content;
  },

  // Replace error responses
  replaceErrorResponses: (content) => {
    // Replace NextResponse.json({ error: ... }, { status: 401 })
    content = content.replace(
      /return\s+NextResponse\.json\(\s*{\s*error:\s*['"]([^'"]+)['"]\s*}\s*,\s*{\s*status:\s*401\s*}\s*\)/g,
      'return ApiErrors.UNAUTHORIZED(\'$1\')'
    );

    content = content.replace(
      /return\s+NextResponse\.json\(\s*{\s*error:\s*['"]([^'"]+)['"]\s*}\s*,\s*{\s*status:\s*403\s*}\s*\)/g,
      'return ApiErrors.FORBIDDEN(\'$1\')'
    );

    content = content.replace(
      /return\s+NextResponse\.json\(\s*{\s*error:\s*['"]([^'"]+)['"]\s*}\s*,\s*{\s*status:\s*404\s*}\s*\)/g,
      'throw ApiErrors.NOT_FOUND(\'$1\')'
    );

    content = content.replace(
      /return\s+NextResponse\.json\(\s*{\s*error:\s*['"]([^'"]+)['"]\s*}\s*,\s*{\s*status:\s*400\s*}\s*\)/g,
      'throw ApiErrors.BAD_REQUEST(\'$1\')'
    );

    content = content.replace(
      /return\s+NextResponse\.json\(\s*{\s*error:\s*([^}]+)\s*}\s*,\s*{\s*status:\s*500\s*}\s*\)/g,
      (match, errorContent) => {
        if (errorContent.includes('error.message')) {
          return 'throw ApiErrors.DATABASE_ERROR(\'Database error\', error)';
        }
        return 'throw ApiErrors.INTERNAL_ERROR()';
      }
    );

    // Replace success responses
    content = content.replace(
      /return\s+NextResponse\.json\(\s*{\s*([^}]+)\s*}\s*,\s*{\s*status:\s*201\s*}\s*\)/g,
      (match, dataContent) => {
        // Try to extract data key
        const dataMatch = dataContent.match(/(\w+):\s*(\w+)/);
        if (dataMatch) {
          return `return createSuccessResponse({ ${dataContent} }, 201)`;
        }
        return `return createSuccessResponse({ ${dataContent} }, 201)`;
      }
    );

    content = content.replace(
      /return\s+NextResponse\.json\(\s*{\s*([^}]+)\s*}\s*\)/g,
      (match, dataContent) => {
        // Check if it's pagination-like
        if (dataContent.includes('total') && dataContent.includes('limit')) {
          return `return createPaginatedResponse(data, total, limit, offset)`;
        }
        return `return createSuccessResponse({ ${dataContent} })`;
      }
    );

    return content;
  },

  // Replace getCurrentUser checks
  replaceAuthChecks: (content) => {
    // Pattern: const user = await getCurrentUser(); if (!user) { return ... }
    content = content.replace(
      /const\s+user\s*=\s*await\s+getCurrentUser\(\)\s*;\s*if\s*\(\s*!user\s*\)\s*{[\s\S]*?return\s+NextResponse\.json\([^)]+\)[\s\S]*?}/g,
      '// Auth handled by withAuth middleware'
    );

    return content;
  },

  // Replace console.log/error with logger
  replaceLogging: (content) => {
    content = content.replace(/console\.error\(/g, 'logger.error(');
    content = content.replace(/console\.log\(/g, 'logger.info(');
    content = content.replace(/console\.warn\(/g, 'logger.warn(');
    content = content.replace(/console\.debug\(/g, 'logger.debug(');
    return content;
  },
};

function migrateRoute(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;

    // Skip if already migrated (has withErrorHandler)
    if (content.includes('withErrorHandler') && content.includes('withAuth')) {
      return { migrated: false, reason: 'Already migrated' };
    }

    // Skip webhooks and cron jobs (may not need auth)
    if (filePath.includes('webhook') || filePath.includes('cron')) {
      return { migrated: false, reason: 'Webhook/cron - skip' };
    }

    // Apply all migration patterns
    content = MIGRATION_PATTERNS.addImports(content);
    content = MIGRATION_PATTERNS.fixImports(content);
    content = MIGRATION_PATTERNS.replaceLogging(content);
    content = MIGRATION_PATTERNS.replaceErrorResponses(content);
    content = MIGRATION_PATTERNS.replaceAuthChecks(content);
    content = MIGRATION_PATTERNS.wrapHandlers(content);

    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      return { migrated: true, changes: 'Applied migration patterns' };
    }

    return { migrated: false, reason: 'No changes needed' };
  } catch (error) {
    return { migrated: false, reason: `Error: ${error.message}` };
  }
}

async function migrateAllRoutes() {
  console.log('🚀 Starting Automated Route Migration...\n');

  const files = await glob('app/api/**/*.ts', {
    ignore: ['**/node_modules/**', '**/.next/**', '**/route.example.ts'],
  });

  console.log(`📁 Found ${files.length} API route files\n`);

  const results = {
    migrated: [],
    skipped: [],
    errors: [],
  };

  for (const file of files) {
    const result = migrateRoute(file);
    const relativePath = path.relative(process.cwd(), file);

    if (result.migrated) {
      results.migrated.push(relativePath);
      console.log(`✅ ${relativePath}`);
    } else if (result.reason?.includes('Error')) {
      results.errors.push({ file: relativePath, error: result.reason });
      console.log(`❌ ${relativePath} - ${result.reason}`);
    } else {
      results.skipped.push({ file: relativePath, reason: result.reason });
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Migrated: ${results.migrated.length}`);
  console.log(`   ⏭️  Skipped: ${results.skipped.length}`);
  console.log(`   ❌ Errors: ${results.errors.length}`);

  // Save report
  const report = {
    timestamp: new Date().toISOString(),
    totalFiles: files.length,
    results,
  };

  fs.writeFileSync(
    'docs/AUTOMATED_MIGRATION_REPORT.json',
    JSON.stringify(report, null, 2)
  );

  console.log(`\n✅ Report saved to docs/AUTOMATED_MIGRATION_REPORT.json\n`);

  return results;
}

migrateAllRoutes().catch(console.error);

