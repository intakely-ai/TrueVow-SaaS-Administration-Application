/**
 * Generate Comprehensive Test Files for API Routes
 * 
 * Creates test files for all API endpoints
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

const TEST_TEMPLATE = (routePath, methods) => `/**
 * API Tests for ${routePath}
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { ${methods.map(m => m).join(', ')} } from '@/${routePath}';
import { createMockRequest, createAuthenticatedRequest, expectErrorResponse, expectSuccessResponse, expectPaginatedResponse } from '../helpers/api-test-helpers';

// Mock dependencies
jest.mock('@/lib/supabaseClient', () => ({
  adminSupabase: {
    from: jest.fn(),
  },
}));

jest.mock('@/lib/auth', () => ({
  getCurrentUser: jest.fn(),
}));

jest.mock('@/lib/api/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  },
}));

describe('${routePath}', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

${methods.map(method => `  describe('${method} ${routePath}', () => {
    it('should return 401 when not authenticated', async () => {
      const { getCurrentUser } = require('@/lib/auth');
      getCurrentUser.mockResolvedValue(null);

      const request = createMockRequest('${method}', '${routePath}');
      const response = await ${method}(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expectErrorResponse(data, 401, 'UNAUTHORIZED');
    });

    it('should handle request successfully', async () => {
      const { getCurrentUser } = require('@/lib/auth');
      const { adminSupabase } = require('@/lib/supabaseClient');

      getCurrentUser.mockResolvedValue({ id: 'user-1' });

      // TODO: Add specific test cases based on route functionality
      const request = createAuthenticatedRequest('${method}', '${routePath}');
      const response = await ${method}(request);

      expect(response.status).toBeGreaterThanOrEqual(200);
      expect(response.status).toBeLessThan(500);
    });
  });`).join('\n\n')}
});
`;

function extractMethods(content) {
  const methods = [];
  const methodPattern = /export\s+(?:const|async\s+function)\s+(GET|POST|PUT|PATCH|DELETE)/g;
  let match;
  
  while ((match = methodPattern.exec(content)) !== null) {
    if (!methods.includes(match[1])) {
      methods.push(match[1]);
    }
  }
  
  return methods;
}

function getRoutePath(filePath) {
  // Convert file path to import path
  const relative = path.relative(process.cwd(), filePath);
  return relative.replace(/\\/g, '/').replace(/\.ts$/, '');
}

function getTestPath(filePath) {
  // Convert app/api/v1/tenants/route.ts to tests/api/v1/tenants.test.ts
  const relative = path.relative(process.cwd(), filePath);
  const testPath = relative
    .replace(/^app\//, 'tests/')
    .replace(/route\.ts$/, 'test.ts')
    .replace(/\[([^\]]+)\]/g, '$1'); // Remove brackets for test file names
  
  return path.join(process.cwd(), testPath);
}

async function createTestFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const methods = extractMethods(content);
    
    if (methods.length === 0) {
      return { created: false, reason: 'No handlers found' };
    }

    const routePath = getRoutePath(filePath);
    const testPath = getTestPath(filePath);
    const testDir = path.dirname(testPath);

    // Create directory if it doesn't exist
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }

    // Skip if test already exists
    if (fs.existsSync(testPath)) {
      return { created: false, reason: 'Test file already exists' };
    }

    // Generate test content
    const testContent = TEST_TEMPLATE(routePath, methods);

    // Write test file
    fs.writeFileSync(testPath, testContent, 'utf8');

    return { created: true, testPath: path.relative(process.cwd(), testPath) };
  } catch (error) {
    return { created: false, reason: `Error: ${error.message}` };
  }
}

async function createAllTests() {
  console.log('🧪 Creating Comprehensive Test Files...\n');

  const files = await glob('app/api/**/*.ts', {
    ignore: ['**/node_modules/**', '**/.next/**', '**/route.example.ts'],
  });

  console.log(`📁 Processing ${files.length} API route files...\n`);

  const results = {
    created: [],
    skipped: [],
    errors: [],
  };

  for (const file of files) {
    const result = await createTestFile(file);

    if (result.created) {
      results.created.push(result.testPath);
      console.log(`✅ Created: ${result.testPath}`);
    } else if (result.reason?.includes('Error')) {
      results.errors.push({ file, error: result.reason });
      console.log(`❌ ${file} - ${result.reason}`);
    } else {
      results.skipped.push({ file, reason: result.reason });
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Created: ${results.created.length}`);
  console.log(`   ⏭️  Skipped: ${results.skipped.length}`);
  console.log(`   ❌ Errors: ${results.errors.length}`);

  // Save report
  const report = {
    timestamp: new Date().toISOString(),
    totalFiles: files.length,
    results,
  };

  fs.writeFileSync(
    'docs/TEST_CREATION_REPORT.json',
    JSON.stringify(report, null, 2)
  );

  console.log(`\n✅ Report saved to docs/TEST_CREATION_REPORT.json\n`);

  return results;
}

createAllTests().catch(console.error);

