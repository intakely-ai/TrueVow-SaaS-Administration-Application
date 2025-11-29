/**
 * API Tests for /api/v1/tenants
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { GET, POST } from '@/app/api/v1/tenants/route';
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

describe('GET /api/v1/tenants', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 401 when not authenticated', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue(null);

    const request = createMockRequest('GET', '/api/v1/tenants');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(401);
    expectErrorResponse(data, 401, 'UNAUTHORIZED');
  });

  it('should return tenants with pagination', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    const { adminSupabase } = require('@/lib/supabaseClient');

    getCurrentUser.mockResolvedValue({ id: 'user-1' });

    const mockTenants = [
      {
        tenant_id: 'tenant-1',
        firm_name: 'Test Firm',
        account_status: 'active',
        created_at: new Date().toISOString(),
      },
    ];

    const mockQuery = {
      select: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockResolvedValue({
        data: mockTenants,
        error: null,
      }),
      eq: jest.fn().mockReturnThis(),
    };

    adminSupabase.from.mockReturnValue(mockQuery);

    const request = createAuthenticatedRequest('GET', '/api/v1/tenants?limit=10&offset=0');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expectPaginatedResponse(data);
    expect(Array.isArray(data.data)).toBe(true);
  });

  it('should validate query parameters', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue({ id: 'user-1' });

    // Invalid limit (too high)
    const request = createMockRequest('GET', '/api/v1/tenants?limit=1000&offset=0');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expectErrorResponse(data, 400, 'VALIDATION_ERROR');
  });

  it('should filter by status when provided', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    const { adminSupabase } = require('@/lib/supabaseClient');

    getCurrentUser.mockResolvedValue({ id: 'user-1' });

    const mockQuery = {
      select: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockResolvedValue({
        data: [],
        error: null,
      }),
      eq: jest.fn().mockReturnThis(),
    };

    adminSupabase.from.mockReturnValue(mockQuery);

    const request = createAuthenticatedRequest('GET', '/api/v1/tenants?status=active&limit=10&offset=0');
    await GET(request);

    expect(mockQuery.eq).toHaveBeenCalledWith('account_status', 'active');
  });
});

describe('POST /api/v1/tenants', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 401 when not authenticated', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue(null);

    const request = createMockRequest('POST', '/api/v1/tenants', {
      firm_name: 'Test Firm',
      slug: 'test-firm',
      primary_contact_email: 'test@example.com',
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(401);
    expectErrorResponse(data, 401, 'UNAUTHORIZED');
  });

  it('should validate required fields', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue({ id: 'user-1' });

    // Missing required fields
    const request = createAuthenticatedRequest('POST', '/api/v1/tenants', {
      firm_name: 'Test Firm',
      // Missing slug and email
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expectErrorResponse(data, 400, 'VALIDATION_ERROR');
  });

  it('should validate email format', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    getCurrentUser.mockResolvedValue({ id: 'user-1' });

    const request = createAuthenticatedRequest('POST', '/api/v1/tenants', {
      firm_name: 'Test Firm',
      slug: 'test-firm',
      primary_contact_email: 'invalid-email',
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expectErrorResponse(data, 400, 'VALIDATION_ERROR');
  });

  it('should return 409 if slug already exists', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    const { adminSupabase } = require('@/lib/supabaseClient');

    getCurrentUser.mockResolvedValue({ id: 'user-1' });

    const mockQuery = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { tenant_id: 'existing-tenant' },
        error: null,
      }),
    };

    adminSupabase.from.mockReturnValue(mockQuery);

    const request = createAuthenticatedRequest('POST', '/api/v1/tenants', {
      firm_name: 'Test Firm',
      slug: 'existing-slug',
      primary_contact_email: 'test@example.com',
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(409);
    expectErrorResponse(data, 409, 'CONFLICT');
  });

  it('should create tenant successfully', async () => {
    const { getCurrentUser } = require('@/lib/auth');
    const { adminSupabase } = require('@/lib/supabaseClient');

    getCurrentUser.mockResolvedValue({ id: 'user-1' });

    const mockCheckQuery = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: null,
        error: { code: 'PGRST116' }, // Not found
      }),
    };

    const mockInsertQuery = {
      insert: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: {
          tenant_id: 'new-tenant',
          firm_name: 'Test Firm',
          slug: 'test-firm',
        },
        error: null,
      }),
    };

    adminSupabase.from
      .mockReturnValueOnce(mockCheckQuery) // Slug check
      .mockReturnValueOnce(mockInsertQuery); // Insert

    const request = createAuthenticatedRequest('POST', '/api/v1/tenants', {
      firm_name: 'Test Firm',
      slug: 'test-firm',
      primary_contact_email: 'test@example.com',
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(201);
    expectSuccessResponse(data, 201);
    expect(data.data).toHaveProperty('tenant_id');
  });
});

