/**
 * Jest Test Setup
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), '.env.local') });

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.ADMIN_DATABASE_URL = process.env.ADMIN_DATABASE_URL || 'postgresql://test:test@localhost:5432/test';
process.env.NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
process.env.TEST_API_URL = process.env.TEST_API_URL || 'http://localhost:3000';

// Suppress console logs in tests (optional - uncomment if needed)
// global.console = {
//   ...console,
//   log: jest.fn(),
//   debug: jest.fn(),
//   info: jest.fn(),
//   warn: jest.fn(),
//   error: jest.fn(),
// };

