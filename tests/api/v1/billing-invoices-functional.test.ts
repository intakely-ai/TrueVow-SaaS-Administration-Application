/**
 * Functional Tests for /api/v1/billing/invoices
 * 
 * These tests actually run against the API with real data
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { seedTestInvoice, seedTestTenant, seedTestUser, cleanupTestData, seedTestScenario } from '../../helpers/test-data-seeder';
import { makeApiRequest } from '../../helpers/api-test-helpers';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

describe('Billing Invoices API - Functional Tests', () => {
  let testData: Awaited<ReturnType<typeof seedTestScenario>>;
  let testInvoice: Awaited<ReturnType<typeof seedTestInvoice>>;

  beforeAll(async () => {
    testData = await seedTestScenario();
    testInvoice = await seedTestInvoice({ tenant_id: testData.tenant.tenant_id });
  });

  afterAll(async () => {
    if (testInvoice) {
      await cleanupTestData(undefined, undefined, undefined, undefined, undefined, testInvoice.invoice_id);
    }
    if (testData) {
      await testData.cleanup();
    }
  });

  describe('GET /api/v1/billing/invoices', () => {
    it('should return invoices successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/billing/invoices`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('invoices');
      expect(Array.isArray(data.data.invoices)).toBe(true);
    });

    it('should filter invoices by tenant_id', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/billing/invoices?tenant_id=${testData.tenant.tenant_id}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.invoices)).toBe(true);
    });

    it('should filter invoices by status', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/billing/invoices?status=draft`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.invoices)).toBe(true);
    });

    it('should paginate results', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/billing/invoices?limit=10`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.invoices)).toBe(true);
      expect(data.data.invoices.length).toBeLessThanOrEqual(10);
    });

    it('should find our test invoice', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/billing/invoices?tenant_id=${testData.tenant.tenant_id}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      const found = data.data.invoices.some((invoice: any) => 
        invoice.invoice_id === testInvoice.invoice_id
      );
      expect(found).toBe(true);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty results gracefully', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/billing/invoices?status=nonexistent-status-xyz`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.invoices)).toBe(true);
    });

    it('should handle invalid pagination parameters', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/billing/invoices?limit=-1`,
        {
          method: 'GET',
        }
      );

      // Should either default or return error
      expect([200, 400]).toContain(response.status);
    });

    it('should handle large limit values', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/billing/invoices?limit=1000`,
        {
          method: 'GET',
        }
      );

      // Should either cap at max or return error
      expect([200, 400]).toContain(response.status);
    });
  });
});

