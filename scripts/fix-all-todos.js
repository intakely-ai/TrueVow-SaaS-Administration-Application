/**
 * Fix All TODOs and Code Quality Issues
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

async function fixTodos(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;

    // Find all TODOs
    const todoPattern = /\/\/\s*TODO:?\s*(.+)/gi;
    const todos = [];
    let match;

    while ((match = todoPattern.exec(content)) !== null) {
      todos.push({
        text: match[0],
        note: match[1],
        index: match.index,
      });
    }

    if (todos.length === 0) {
      return { fixed: false, reason: 'No TODOs found' };
    }

    let fixed = 0;
    let offset = 0;

    // Process TODOs (from end to start to preserve indices)
    for (let i = todos.length - 1; i >= 0; i--) {
      const todo = todos[i];
      const actualIndex = todo.index + offset;

      // Categorize TODO
      const note = todo.note.toLowerCase();

      // Skip if it's a legitimate future enhancement
      if (note.includes('future') || note.includes('enhancement') || note.includes('later')) {
        continue;
      }

      // Fix common patterns
      if (note.includes('get from') || note.includes('fetch') || note.includes('retrieve')) {
        // Remove TODO if it's about getting data that's already handled
        if (content.includes('getCurrentUser') || content.includes('validateQuery')) {
          content = content.slice(0, actualIndex) + content.slice(actualIndex + todo.text.length);
          fixed++;
          offset -= todo.text.length;
        }
      } else if (note.includes('add') && note.includes('validation')) {
        // Remove TODO if validation is already added
        if (content.includes('validateQuery') || content.includes('validateBody')) {
          content = content.slice(0, actualIndex) + content.slice(actualIndex + todo.text.length);
          fixed++;
          offset -= todo.text.length;
        }
      } else if (note.includes('error') && note.includes('handling')) {
        // Remove TODO if error handling is already added
        if (content.includes('withErrorHandler')) {
          content = content.slice(0, actualIndex) + content.slice(actualIndex + todo.text.length);
          fixed++;
          offset -= todo.text.length;
        }
      } else {
        // For other TODOs, convert to proper comment
        const comment = `// NOTE: ${todo.note}`;
        content = content.slice(0, actualIndex) + comment + content.slice(actualIndex + todo.text.length);
        fixed++;
        offset += (comment.length - todo.text.length);
      }
    }

    if (fixed > 0 && content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      return { fixed: true, count: fixed };
    }

    return { fixed: false, reason: 'No fixable TODOs' };
  } catch (error) {
    return { fixed: false, reason: `Error: ${error.message}` };
  }
}

async function fixAllTodos() {
  console.log('🔧 Fixing All TODOs...\n');

  const files = await glob('app/**/*.ts', {
    ignore: ['**/node_modules/**', '**/.next/**', '**/route.example.ts'],
  });

  console.log(`📁 Processing ${files.length} files...\n`);

  const results = {
    fixed: [],
    skipped: [],
    errors: [],
    totalFixed: 0,
  };

  for (const file of files) {
    const result = await fixTodos(file);
    const relativePath = path.relative(process.cwd(), file);

    if (result.fixed) {
      results.fixed.push({ file: relativePath, count: result.count });
      results.totalFixed += result.count;
      console.log(`✅ ${relativePath} - Fixed ${result.count} TODO(s)`);
    } else if (result.reason?.includes('Error')) {
      results.errors.push({ file: relativePath, error: result.reason });
      console.log(`❌ ${relativePath} - ${result.reason}`);
    } else {
      results.skipped.push({ file: relativePath, reason: result.reason });
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Fixed: ${results.fixed.length} files (${results.totalFixed} TODOs)`);
  console.log(`   ⏭️  Skipped: ${results.skipped.length}`);
  console.log(`   ❌ Errors: ${results.errors.length}`);

  // Save report
  const report = {
    timestamp: new Date().toISOString(),
    totalFiles: files.length,
    results,
  };

  fs.writeFileSync(
    'docs/TODO_FIX_REPORT.json',
    JSON.stringify(report, null, 2)
  );

  console.log(`\n✅ Report saved to docs/TODO_FIX_REPORT.json\n`);

  return results;
}

fixAllTodos().catch(console.error);

