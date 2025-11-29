/**
 * Manual Validation Fix - Add validation to routes that need it
 * 
 * This script manually adds validation to routes based on their specific needs
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

// Route-specific validation schemas
const routeValidationSchemas = {
  // Tasks routes
  'app/api/v1/tasks/route.ts': {
    query: `const querySchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']).optional(),
  assignee_id: z.string().uuid().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});`,
    body: `const createTaskBodySchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']).default('pending'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  assignee_id: z.string().uuid().optional(),
  due_date: z.string().datetime().optional(),
  tags: z.array(z.string()).optional(),
});`,
  },
};

async function addManualValidation(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(process.cwd(), filePath);

    // Check if already has validation
    if (content.includes('validateQuery') || content.includes('validateBody')) {
      return { fixed: false, reason: 'Already has validation' };
    }

    // Get schema for this route if available
    const schema = routeValidationSchemas[relativePath];
    if (!schema) {
      return { fixed: false, reason: 'No schema defined' };
    }

    // Add imports if needed
    if (!content.includes("from '@/lib/api/validation'")) {
      const importRegex = /^import\s+.*$/gm;
      const imports = content.match(importRegex) || [];
      
      if (imports.length > 0) {
        const lastImport = imports[imports.length - 1];
        const lastImportIndex = content.lastIndexOf(lastImport);
        const insertIndex = lastImportIndex + lastImport.length;
        
        content = content.slice(0, insertIndex) + 
                  "\nimport { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';" + 
                  "\nimport { z } from 'zod';" +
                  content.slice(insertIndex);
      }
    }

    // Add query schema before GET handler
    if (schema.query && content.includes('export') && content.includes('GET')) {
      const getHandlerMatch = content.match(/export\s+const\s+GET\s*=/);
      if (getHandlerMatch) {
        const insertIndex = getHandlerMatch.index;
        content = content.slice(0, insertIndex) + schema.query + '\n\n' + content.slice(insertIndex);
        
        // Add validation call in handler
        const handlerBodyMatch = content.match(/export\s+const\s+GET\s*=\s*withErrorHandler\s*\(\s*withAuth\s*\(\s*async\s*\([^)]*\)\s*=>\s*{/);
        if (handlerBodyMatch) {
          const handlerStart = handlerBodyMatch.index + handlerBodyMatch[0].length;
          content = content.slice(0, handlerStart) + 
                    '\n    const query = await validateQuery(request, querySchema);\n' +
                    content.slice(handlerStart);
        }
      }
    }

    // Add body schema before POST handler
    if (schema.body && content.includes('export') && content.includes('POST')) {
      const postHandlerMatch = content.match(/export\s+const\s+POST\s*=/);
      if (postHandlerMatch) {
        const insertIndex = postHandlerMatch.index;
        content = content.slice(0, insertIndex) + schema.body + '\n\n' + content.slice(insertIndex);
        
        // Add validation call in handler
        const handlerBodyMatch = content.match(/export\s+const\s+POST\s*=\s*withErrorHandler\s*\(\s*withAuth\s*\(\s*async\s*\([^)]*\)\s*=>\s*{/);
        if (handlerBodyMatch) {
          const handlerStart = handlerBodyMatch.index + handlerBodyMatch[0].length;
          content = content.slice(0, handlerStart) + 
                    '\n    const body = await validateBody(request, createTaskBodySchema);\n' +
                    content.slice(handlerStart);
        }
      }
    }

    fs.writeFileSync(filePath, content, 'utf8');
    return { fixed: true };
  } catch (error) {
    return { fixed: false, reason: `Error: ${error.message}` };
  }
}

async function fixManualValidation() {
  console.log('🔧 Adding Manual Validation to Routes...\n');

  const files = Object.keys(routeValidationSchemas);
  console.log(`📁 Processing ${files.length} files with manual schemas...\n`);

  const results = {
    fixed: [],
    skipped: [],
    errors: [],
  };

  for (const file of files) {
    const fullPath = path.join(process.cwd(), file);
    if (!fs.existsSync(fullPath)) {
      results.skipped.push({ file, reason: 'File not found' });
      continue;
    }

    const result = await addManualValidation(fullPath);

    if (result.fixed) {
      results.fixed.push(file);
      console.log(`✅ ${file}`);
    } else {
      results.skipped.push({ file, reason: result.reason });
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Fixed: ${results.fixed.length}`);
  console.log(`   ⏭️  Skipped: ${results.skipped.length}\n`);

  return results;
}

fixManualValidation().catch(console.error);

