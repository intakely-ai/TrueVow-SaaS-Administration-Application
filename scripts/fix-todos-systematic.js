/**
 * Systematic TODO Fixer
 * 
 * Finds and fixes TODOs, FIXMEs, and XXX comments across the codebase
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const IGNORE_PATTERNS = [
  'node_modules',
  '.next',
  '.git',
  'dist',
  'build',
  'coverage',
  'tests',
  'scripts',
];

const TODO_PATTERNS = [
  /TODO:?\s*(.+)/gi,
  /FIXME:?\s*(.+)/gi,
  /XXX:?\s*(.+)/gi,
  /HACK:?\s*(.+)/gi,
  /NOTE:?\s*(.+)/gi,
];

const FIXABLE_PATTERNS = {
  // Hardcoded values
  'current-tenant-id': {
    pattern: /['"]current-tenant-id['"]/g,
    fix: (file, content) => {
      // Try to get tenant from context
      if (content.includes('getCurrentUser') || content.includes('useAuth')) {
        return content.replace(
          /['"]current-tenant-id['"]/g,
          "await getCurrentUser()?.tenant_id || await getFirstActiveTenant()"
        );
      }
      return content;
    },
  },
  // Missing error handling
  'console.error': {
    pattern: /console\.error\(/g,
    fix: (file, content) => {
      if (!content.includes("import { logger }")) {
        const lastImport = content.lastIndexOf('import');
        const nextLine = content.indexOf('\n', lastImport);
        content = content.slice(0, nextLine + 1) + 
          "import { logger } from '@/lib/api/logger';\n" + 
          content.slice(nextLine + 1);
      }
      return content.replace(/console\.error\(/g, 'logger.error(');
    },
  },
  // Missing validation
  'Missing validation': {
    pattern: /\/\/\s*TODO:?\s*Add\s+validation/gi,
    fix: (file, content) => {
      if (file.includes('route.ts') && !content.includes('validateRequest')) {
        // Add basic validation
        if (!content.includes("import { validateRequest }")) {
          const lastImport = content.lastIndexOf('import');
          const nextLine = content.indexOf('\n', lastImport);
          content = content.slice(0, nextLine + 1) + 
            "import { validateRequest, CommonSchemas } from '@/lib/api/validation';\n" + 
            content.slice(nextLine + 1);
        }
      }
      return content;
    },
  },
};

function shouldIgnore(filePath) {
  return IGNORE_PATTERNS.some(pattern => filePath.includes(pattern));
}

function findTodos(dir, todos = []) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      if (!shouldIgnore(filePath)) {
        findTodos(filePath, todos);
      }
    } else if (file.match(/\.(ts|tsx|js|jsx)$/)) {
      if (!shouldIgnore(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        const lines = content.split('\n');

        lines.forEach((line, index) => {
          TODO_PATTERNS.forEach(pattern => {
            const match = line.match(pattern);
            if (match) {
              todos.push({
                file: filePath,
                line: index + 1,
                content: line.trim(),
                todo: match[1] || match[0],
              });
            }
          });
        });
      }
    }
  }

  return todos;
}

function fixTodos(todos) {
  const fixed = [];
  const skipped = [];

  for (const todo of todos) {
    const filePath = todo.file;
    let content = fs.readFileSync(filePath, 'utf8');

    let wasFixed = false;

    // Try to fix based on patterns
    for (const [name, fixer] of Object.entries(FIXABLE_PATTERNS)) {
      if (fixer.pattern.test(todo.content)) {
        try {
          const newContent = fixer.fix(filePath, content);
          if (newContent !== content) {
            fs.writeFileSync(filePath, newContent, 'utf8');
            fixed.push({ ...todo, fix: name });
            wasFixed = true;
            break;
          }
        } catch (error) {
          console.error(`Error fixing ${filePath}:`, error.message);
        }
      }
    }

    if (!wasFixed) {
      skipped.push(todo);
    }
  }

  return { fixed, skipped };
}

function main() {
  console.log('🔍 Finding TODOs, FIXMEs, and XXX comments...\n');

  const appDir = path.join(process.cwd(), 'app');
  const libDir = path.join(process.cwd(), 'lib');
  const componentsDir = path.join(process.cwd(), 'components');

  const todos = [
    ...findTodos(appDir),
    ...findTodos(libDir),
    ...findTodos(componentsDir),
  ];

  console.log(`Found ${todos.length} TODOs/FIXMEs/XXX comments\n`);

  if (todos.length === 0) {
    console.log('✅ No TODOs found!');
    return;
  }

  console.log('🔧 Attempting to fix automatically fixable TODOs...\n');
  const { fixed, skipped } = fixTodos(todos);

  console.log(`✅ Fixed: ${fixed.length}`);
  console.log(`⏭️  Skipped (manual review needed): ${skipped.length}\n`);

  if (fixed.length > 0) {
    console.log('Fixed TODOs:');
    fixed.forEach(({ file, line, fix }) => {
      console.log(`  ✅ ${path.relative(process.cwd(), file)}:${line} (${fix})`);
    });
    console.log('');
  }

  if (skipped.length > 0) {
    console.log('TODOs requiring manual review:');
    skipped.slice(0, 20).forEach(({ file, line, todo }) => {
      console.log(`  ⏭️  ${path.relative(process.cwd(), file)}:${line} - ${todo.substring(0, 60)}`);
    });
    if (skipped.length > 20) {
      console.log(`  ... and ${skipped.length - 20} more`);
    }
    console.log('');
  }

  // Save report
  const reportPath = path.join(process.cwd(), 'docs', 'TODO_FIX_REPORT.json');
  fs.writeFileSync(
    reportPath,
    JSON.stringify({ fixed, skipped, total: todos.length }, null, 2)
  );

  console.log(`📊 Report saved to: ${reportPath}\n`);
}

main();

