/**
 * Batch Add Validation to Routes
 * 
 * Adds basic validation schemas to routes missing validation
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

async function addValidation(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;

    // Skip if already has validation
    if (content.includes('validateQuery') || 
        content.includes('validateBody') || 
        content.includes('validateParams') ||
        content.includes('z.object')) {
      return { fixed: false, reason: 'Already has validation' };
    }

    // Skip if no handlers
    const hasHandler = /export\s+(async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE)/.test(content) ||
                      /export\s+const\s+(GET|POST|PUT|PATCH|DELETE)\s*=/.test(content);

    if (!hasHandler) {
      return { fixed: false, reason: 'No handlers found' };
    }

    // Check if route uses query params or body
    const usesQueryParams = content.includes('searchParams.get') || content.includes('request.nextUrl.searchParams');
    const usesBody = content.includes('request.json()') || content.includes('await request.json()');
    const usesParams = /params\.(id|tenant_id|lead_id|task_id|ticket_id)/.test(content);

    if (!usesQueryParams && !usesBody && !usesParams) {
      return { fixed: false, reason: 'No input to validate' };
    }

    // Add validation imports if not present
    if (!content.includes("from '@/lib/api/validation'")) {
      const importRegex = /^import\s+.*$/gm;
      const imports = content.match(importRegex) || [];
      
      if (imports.length > 0) {
        const lastImport = imports[imports.length - 1];
        const lastImportIndex = content.lastIndexOf(lastImport);
        const insertIndex = lastImportIndex + lastImport.length;
        
        content = content.slice(0, insertIndex) + 
                  "\nimport { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation';" + 
                  "\nimport { z } from 'zod';" +
                  content.slice(insertIndex);
      } else {
        content = "import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation';\n" +
                  "import { z } from 'zod';\n\n" + content;
      }
    }

    // Add validation schemas and usage
    let validationAdded = false;

    // For GET requests with query params
    if (usesQueryParams && content.includes('GET')) {
      // Find the handler
      const handlerMatch = content.match(/export\s+const\s+GET\s*=\s*withErrorHandler\s*\(\s*withAuth\s*\(\s*async\s*\([^)]*\)\s*=>\s*{/);
      if (handlerMatch) {
        const handlerStart = handlerMatch.index + handlerMatch[0].length;
        
        // Create basic query schema
        const querySchema = `const querySchema = z.object({\n  limit: CommonSchemas.pagination.shape.limit,\n  offset: CommonSchemas.pagination.shape.offset,\n});\n\n`;
        
        // Add schema before handler
        const schemaInsert = handlerMatch.index;
        content = content.slice(0, schemaInsert) + querySchema + content.slice(schemaInsert);
        
        // Add validation call at start of handler
        const validationCall = `    const { limit, offset } = await validateQuery(request, querySchema);\n\n`;
        content = content.slice(0, handlerStart) + validationCall + content.slice(handlerStart);
        validationAdded = true;
      }
    }

    // For POST/PUT/PATCH with body
    if (usesBody && (content.includes('POST') || content.includes('PUT') || content.includes('PATCH'))) {
      const method = content.includes('POST') ? 'POST' : content.includes('PUT') ? 'PUT' : 'PATCH';
      const handlerMatch = content.match(new RegExp(`export\\s+const\\s+${method}\\s*=\\s*withErrorHandler\\s*\\(\\s*withAuth\\s*\\(\\s*async\\s*\\([^)]*\\)\\s*=>\\s*{`));
      
      if (handlerMatch) {
        const handlerStart = handlerMatch.index + handlerMatch[0].length;
        
        // Create basic body schema (will need manual refinement)
        const bodySchema = `const ${method.toLowerCase()}BodySchema = z.object({\n  // TODO: Add specific fields based on route requirements\n});\n\n`;
        
        // Add schema before handler
        const schemaInsert = handlerMatch.index;
        content = content.slice(0, schemaInsert) + bodySchema + content.slice(schemaInsert);
        
        // Add validation call
        const validationCall = `    const body = await validateBody(request, ${method.toLowerCase()}BodySchema);\n\n`;
        content = content.slice(0, handlerStart) + validationCall + content.slice(handlerStart);
        validationAdded = true;
      }
    }

    // For routes with path params
    if (usesParams) {
      const handlerMatch = content.match(/export\s+const\s+(GET|POST|PUT|PATCH|DELETE)\s*=\s*withErrorHandler\s*\(\s*withAuth\s*\(\s*async\s*\([^)]*context[^)]*\)\s*=>\s*{/);
      
      if (handlerMatch) {
        const handlerStart = handlerMatch.index + handlerMatch[0].length;
        
        // Create basic params schema
        const paramsSchema = `const paramsSchema = z.object({\n  id: z.string().uuid().optional(),\n  tenant_id: CommonSchemas.tenantId.optional(),\n  lead_id: z.string().uuid().optional(),\n  task_id: z.string().uuid().optional(),\n  ticket_id: z.string().uuid().optional(),\n});\n\n`;
        
        // Add schema before handler
        const schemaInsert = handlerMatch.index;
        content = content.slice(0, schemaInsert) + paramsSchema + content.slice(schemaInsert);
        
        // Add validation call
        const validationCall = `    const params = validateParams(context.params, paramsSchema);\n\n`;
        content = content.slice(0, handlerStart) + validationCall + content.slice(handlerStart);
        validationAdded = true;
      }
    }

    if (validationAdded && content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      return { fixed: true, note: 'Basic validation added - may need refinement' };
    }

    return { fixed: false, reason: 'Could not add validation automatically' };
  } catch (error) {
    return { fixed: false, reason: `Error: ${error.message}` };
  }
}

async function addValidationToAll() {
  console.log('✅ Adding Validation to Routes...\n');

  // Read security audit report
  let missingValidationFiles = [];
  try {
    const auditReport = JSON.parse(fs.readFileSync('docs/SECURITY_AUDIT_REPORT.json', 'utf8'));
    missingValidationFiles = auditReport.issues.missingValidation.map(issue => issue.file);
  } catch (error) {
    console.log('⚠️  Could not read audit report, scanning all files...\n');
    const files = await glob('app/api/**/*.ts', {
      ignore: ['**/node_modules/**', '**/.next/**', '**/route.example.ts'],
    });
    missingValidationFiles = files.map(f => path.relative(process.cwd(), f));
  }

  console.log(`📁 Processing ${missingValidationFiles.length} files...\n`);

  const results = {
    fixed: [],
    skipped: [],
    errors: [],
  };

  for (const file of missingValidationFiles) {
    const fullPath = path.join(process.cwd(), file);
    if (!fs.existsSync(fullPath)) {
      results.skipped.push({ file, reason: 'File not found' });
      continue;
    }

    const result = await addValidation(fullPath);

    if (result.fixed) {
      results.fixed.push({ file, note: result.note });
      console.log(`✅ ${file}${result.note ? ` - ${result.note}` : ''}`);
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
    totalFiles: missingValidationFiles.length,
    results,
  };

  fs.writeFileSync(
    'docs/VALIDATION_ADD_REPORT.json',
    JSON.stringify(report, null, 2)
  );

  console.log(`\n✅ Report saved to docs/VALIDATION_ADD_REPORT.json\n`);

  return results;
}

addValidationToAll().catch(console.error);

