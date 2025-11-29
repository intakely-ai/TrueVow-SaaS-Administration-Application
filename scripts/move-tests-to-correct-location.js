/**
 * Move test files from app/api to tests/ directory
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

async function moveTests() {
  console.log('📦 Moving test files to correct location...\n');

  // Find all test.ts files in app/api
  const testFiles = await glob('app/api/**/test.ts', {
    ignore: ['**/node_modules/**', '**/.next/**'],
  });

  console.log(`📁 Found ${testFiles.length} test files to move\n`);

  let moved = 0;
  let errors = 0;

  for (const testFile of testFiles) {
    try {
      // Convert app/api/v1/tenants/route.ts -> tests/api/v1/tenants.test.ts
      const relativePath = path.relative(process.cwd(), testFile);
      const testPath = relativePath
        .replace(/^app\//, 'tests/')
        .replace(/test\.ts$/, 'test.ts')
        .replace(/\[([^\]]+)\]/g, '$1'); // Remove brackets

      const targetPath = path.join(process.cwd(), testPath);
      const targetDir = path.dirname(targetPath);

      // Create directory if needed
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      // Move file
      const content = fs.readFileSync(testFile, 'utf8');
      
      // Fix import paths in test file
      const fixedContent = content.replace(
        /from\s+['"]@\/(app\/api\/[^'"]+)['"]/g,
        (match, importPath) => {
          // Convert app/api/v1/tenants/route to @/app/api/v1/tenants/route
          return match; // Keep as is for now
        }
      );

      fs.writeFileSync(targetPath, fixedContent, 'utf8');
      fs.unlinkSync(testFile); // Delete original

      moved++;
      console.log(`✅ Moved: ${relativePath} → ${testPath}`);
    } catch (error) {
      errors++;
      console.log(`❌ Error moving ${testFile}: ${error.message}`);
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Moved: ${moved}`);
  console.log(`   ❌ Errors: ${errors}\n`);
}

moveTests().catch(console.error);

