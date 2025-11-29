/**
 * Functional Tests for /api/v1/tenants
 * 
 * These tests actually run against the API with real data
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { seedTestTenant, seedTestUser, cleanupTestData } from '../../helpers/test-data-seeder';
import { makeApiRequest } from '../../helpers/api-test-helpers';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

describe('Tenants API - Functional Tests', () => {
  let testTenant: Awaited<ReturnType<typeof seedTestTenant>>;
  let testUser: Awaited<ReturnType<typeof seedTestUser>>;

  beforeAll(async () => {
    testTenant = await seedTestTenant();
    testUser = await seedTestUser({ tenant_id: testTenant.tenant_id });
  });

  afterAll(async () => {
    await cleanupTestData(testTenant.tenant_id, testUser.id);
  });

  describe('GET /api/v1/tenants', () => {
    it('should return tenants successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/tenants`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      
      expect(data).toHaveProperty('tenants');
      expect(Array.isArray(data.tenants)).toBe(true);
    });

    it('should filter tenants by status', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/tenants?status=active`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      
      if (data.tenants.length > 0) {
        data.tenants.forEach((tenant: any) => {
          expect(tenant.status).toBe('active');
        });
      }
    });

    it('should paginate results', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/tenants?limit=10&offset=0`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.limit).toBe(10);
      expect(data.offset).toBe(0);
    });

    it('should find our test tenant', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/tenants?search=${testTenant.name}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      const found = data.tenants.some((tenant: any) => 
        tenant.tenant_id === testTenant.tenant_id
      );
      expect(found).toBe(true);
    });
  });

  describe('POST /api/v1/tenants', () => {
    it('should create a new tenant successfully', async () => {
      const newTenant = {
        name: `New Test Firm ${Date.now()}`,
        email: `firm-${Date.now()}@example.com`,
        phone: '+15551234567',
        status: 'trial',
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/tenants`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newTenant),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      
      expect(data).toHaveProperty('tenant');
      expect(data.tenant.name).toBe(newTenant.name);
      expect(data.tenant.status).toBe(newTenant.status);

      // Cleanup
      if (data.tenant.tenant_id) {
        await cleanupTestData(data.tenant.tenant_id);
      }
    });

    it('should reject tenant creation without required fields', async () => {
      const invalidTenant = {
        email: 'test@example.com',
        // Missing name
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/tenants`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidTenant),
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    it('should validate email format', async () => {
      const invalidTenant = {
        name: 'Test Firm',
        email: 'invalid-email',
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/tenants`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidTenant),
      });

      expect([400, 422]).toContain(response.status);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty results gracefully', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/tenants?search=nonexistent-tenant-xyz-12345`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.tenants)).toBe(true);
    });

    it('should handle invalid pagination parameters', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/tenants?limit=-1&offset=-1`,
        {
          method: 'GET',
        }
      );

      // Should either default or return error
      expect([200, 400]).toContain(response.status);
    });
  });
});

