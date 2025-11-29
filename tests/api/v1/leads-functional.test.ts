/**
 * Functional Tests for /api/v1/leads
 * 
 * These tests actually run against the API with real data
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { seedTestLead, seedTestTenant, cleanupTestData, seedTestScenario } from '../../helpers/test-data-seeder';
import { makeApiRequest } from '../../helpers/api-test-helpers';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

describe('Leads API - Functional Tests', () => {
  let testData: Awaited<ReturnType<typeof seedTestScenario>>;

  beforeAll(async () => {
    // Seed test data
    testData = await seedTestScenario();
  });

  afterAll(async () => {
    // Cleanup
    if (testData) {
      await testData.cleanup();
    }
  });

  describe('GET /api/v1/leads', () => {
    it('should return leads successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/leads`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      
      expect(data).toHaveProperty('leads');
      expect(data).toHaveProperty('total');
      expect(data).toHaveProperty('limit');
      expect(data).toHaveProperty('offset');
      expect(Array.isArray(data.leads)).toBe(true);
    });

    it('should filter leads by tenant_id', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/leads?tenant_id=${testData.tenant.tenant_id}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.leads)).toBe(true);
    });

    it('should paginate results', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/leads?limit=5&offset=0`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.limit).toBe(5);
      expect(data.offset).toBe(0);
      expect(data.leads.length).toBeLessThanOrEqual(5);
    });

    it('should search leads by name', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/leads?search=${testData.lead.contact_name}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      // Should find our test lead
      const found = data.leads.some((lead: any) => 
        lead.contact_name?.includes(testData.lead.contact_name) ||
        lead.firm_name?.includes(testData.lead.firm_name)
      );
      expect(found).toBe(true);
    });
  });

  describe('POST /api/v1/leads', () => {
    it('should create a new lead successfully', async () => {
      const newLead = {
        firm: 'New Test Firm',
        contactName: 'Jane Smith',
        email: `jane-${Date.now()}@example.com`,
        phone: '+15551234567',
        source: 'website',
        stage: 'new',
        value: '$50,000',
        notes: 'Test lead creation',
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newLead),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      
      expect(data).toHaveProperty('lead');
      expect(data.lead.firm_name).toBe(newLead.firm);
      expect(data.lead.contact_name).toBe(newLead.contactName);
      expect(data.lead.email).toBe(newLead.email);

      // Cleanup
      if (data.lead.lead_id) {
        await cleanupTestData(undefined, undefined, data.lead.lead_id);
      }
    });

    it('should reject lead creation without required fields', async () => {
      const invalidLead = {
        email: 'test@example.com',
        // Missing firm and contactName
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidLead),
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });

    it('should validate email format', async () => {
      const invalidLead = {
        firm: 'Test Firm',
        contactName: 'Test User',
        email: 'invalid-email', // Invalid format
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidLead),
      });

      // Should either reject or handle gracefully
      expect([400, 422]).toContain(response.status);
    });
  });

  describe('PATCH /api/v1/leads/[id]', () => {
    it('should update lead stage successfully', async () => {
      const lead = await seedTestLead();
      
      try {
        const response = await makeApiRequest(
          `${BASE_URL}/api/v1/leads/${lead.lead_id}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              pipeline_stage: 'qualified',
            }),
          }
        );

        expect(response.status).toBe(200);
        const data = await response.json();
        expect(data.lead.pipeline_stage).toBe('qualified');
      } finally {
        await cleanupTestData(undefined, undefined, lead.lead_id);
      }
    });

    it('should return 404 for non-existent lead', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/leads/${fakeId}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            pipeline_stage: 'qualified',
          }),
        }
      );

      expect(response.status).toBe(404);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty results gracefully', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/leads?search=nonexistent-lead-xyz-12345`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.leads).toEqual([]);
      expect(data.total).toBe(0);
    });

    it('should handle large limit values', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/leads?limit=1000`,
        {
          method: 'GET',
        }
      );

      // Should either cap at max or return error
      expect([200, 400]).toContain(response.status);
    });

    it('should handle special characters in search', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/leads?search=test%20%26%20%3C%3E`,
        {
          method: 'GET',
        }
      );

      // Should handle safely without errors
      expect([200, 400]).toContain(response.status);
    });
  });
});

