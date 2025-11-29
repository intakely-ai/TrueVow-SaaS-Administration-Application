/**
 * Batch Fix Authentication Issues
 * 
 * Adds authentication to routes missing it
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

async function fixAuthentication(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;

    // Skip if already has auth
    if (content.includes('withAuth') || 
        content.includes('getCurrentUser') || 
        content.includes('requireAuth')) {
      return { fixed: false, reason: 'Already has auth' };
    }

    // Skip webhooks and cron jobs
    if (filePath.includes('webhook') || filePath.includes('cron')) {
      return { fixed: false, reason: 'Webhook/cron - skip' };
    }

    // Skip public/customer-portal routes
    if (filePath.includes('public') || filePath.includes('customer-portal')) {
      return { fixed: false, reason: 'Public route - skip' };
    }

    // Check if it has handlers
    const hasHandler = /export\s+(async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE)/.test(content) ||
                      /export\s+const\s+(GET|POST|PUT|PATCH|DELETE)\s*=/.test(content);

    if (!hasHandler) {
      return { fixed: false, reason: 'No handlers found' };
    }

    // Add withAuth import if not present
    if (!content.includes("from '@/lib/api/middleware'")) {
      const importRegex = /^import\s+.*$/gm;
      const imports = content.match(importRegex) || [];
      
      if (imports.length > 0) {
        const lastImport = imports[imports.length - 1];
        const lastImportIndex = content.lastIndexOf(lastImport);
        const insertIndex = lastImportIndex + lastImport.length;
        
        content = content.slice(0, insertIndex) + 
                  "\nimport { withErrorHandler, withAuth } from '@/lib/api/middleware';" + 
                  content.slice(insertIndex);
      } else {
        content = "import { withErrorHandler, withAuth } from '@/lib/api/middleware';\n" + content;
      }
    }

    // Wrap handlers with withAuth
    // Pattern 1: export const GET = withErrorHandler(async ...)
    content = content.replace(
      /export\s+const\s+(GET|POST|PUT|PATCH|DELETE)\s*=\s*withErrorHandler\s*\(\s*async/g,
      'export const $1 = withErrorHandler(\n  withAuth(async'
    );

    // Pattern 2: export const GET = async ...
    content = content.replace(
      /export\s+const\s+(GET|POST|PUT|PATCH|DELETE)\s*=\s*async/g,
      'export const $1 = withErrorHandler(\n  withAuth(async'
    );

    // Pattern 3: export async function GET ...
    content = content.replace(
      /export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\s*\(/g,
      (match, method) => {
        return `export const ${method} = withErrorHandler(\n  withAuth(async (`;
      }
    );

    // Fix closing braces for pattern 3
    if (content.includes('export const GET = withErrorHandler')) {
      // Find and fix function closing
      const functionPattern = /export\s+const\s+(GET|POST|PUT|PATCH|DELETE)\s*=\s*withErrorHandler\s*\(\s*withAuth\s*\(\s*async\s*\([^)]*\)\s*=>\s*{/g;
      let match;
      while ((match = functionPattern.exec(content)) !== null) {
        // Find matching closing brace
        let braceCount = 0;
        let foundOpen = false;
        let endIndex = match.index + match[0].length;

        for (let i = endIndex; i < content.length; i++) {
          if (content[i] === '{') {
            braceCount++;
            foundOpen = true;
          } else if (content[i] === '}') {
            braceCount--;
            if (foundOpen && braceCount === 0) {
              // Check if we need to add closing for withAuth and withErrorHandler
              const afterBrace = content.substring(i + 1, i + 10).trim();
              if (!afterBrace.startsWith(')')) {
                content = content.slice(0, i + 1) + '\n  })\n)' + content.slice(i + 1);
              }
              break;
            }
          }
        }
      }
    }

    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      return { fixed: true };
    }

    return { fixed: false, reason: 'No changes needed' };
  } catch (error) {
    return { fixed: false, reason: `Error: ${error.message}` };
  }
}

async function fixAllAuthentication() {
  console.log('🔐 Fixing Authentication Issues...\n');

  // Read security audit report
  let missingAuthFiles = [];
  try {
    const auditReport = JSON.parse(fs.readFileSync('docs/SECURITY_AUDIT_REPORT.json', 'utf8'));
    missingAuthFiles = auditReport.issues.missingAuth.map(issue => issue.file);
  } catch (error) {
    console.log('⚠️  Could not read audit report, scanning all files...\n');
    const files = await glob('app/api/**/*.ts', {
      ignore: ['**/node_modules/**', '**/.next/**', '**/route.example.ts'],
    });
    missingAuthFiles = files.map(f => path.relative(process.cwd(), f));
  }

  console.log(`📁 Processing ${missingAuthFiles.length} files...\n`);

  const results = {
    fixed: [],
    skipped: [],
    errors: [],
  };

  for (const file of missingAuthFiles) {
    const fullPath = path.join(process.cwd(), file);
    if (!fs.existsSync(fullPath)) {
      results.skipped.push({ file, reason: 'File not found' });
      continue;
    }

    const result = await fixAuthentication(fullPath);

    if (result.fixed) {
      results.fixed.push(file);
      console.log(`✅ ${file}`);
    } else if (result.reason?.includes('Error')) {
      results.errors.push({ file, error: result.reason });
      console.log(`❌ ${file} - ${result.reason}`);
    } else {
      results.skipped.push({ file, reason: result.reason });
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Fixed: ${results.fixed.length}`);
  console.log(`   ⏭️  Skipped: ${results.skipped.length}`);
  console.log(`   ❌ Errors: ${results.errors.length}`);

  // Save report
  const report = {
    timestamp: new Date().toISOString(),
    totalFiles: missingAuthFiles.length,
    results,
  };

  fs.writeFileSync(
    'docs/AUTH_FIX_REPORT.json',
    JSON.stringify(report, null, 2)
  );

  console.log(`\n✅ Report saved to docs/AUTH_FIX_REPORT.json\n`);

  return results;
}

fixAllAuthentication().catch(console.error);

