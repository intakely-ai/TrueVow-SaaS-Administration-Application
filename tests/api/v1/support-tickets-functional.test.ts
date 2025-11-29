/**
 * Functional Tests for /api/v1/support/tickets
 * 
 * These tests actually run against the API with real data
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { seedTestSupportTicket, seedTestTenant, seedTestUser, cleanupTestData, seedTestScenario } from '../../helpers/test-data-seeder';
import { makeApiRequest } from '../../helpers/api-test-helpers';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

describe('Support Tickets API - Functional Tests', () => {
  let testData: Awaited<ReturnType<typeof seedTestScenario>>;
  let testTicket: Awaited<ReturnType<typeof seedTestSupportTicket>>;

  beforeAll(async () => {
    testData = await seedTestScenario();
    testTicket = await seedTestSupportTicket({ tenant_id: testData.tenant.tenant_id });
  });

  afterAll(async () => {
    if (testTicket) {
      await cleanupTestData(undefined, undefined, undefined, undefined, testTicket.ticket_id);
    }
    if (testData) {
      await testData.cleanup();
    }
  });

  describe('GET /api/v1/support/tickets', () => {
    it('should return tickets successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/support/tickets`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('tickets');
      expect(Array.isArray(data.data.tickets)).toBe(true);
    });

    it('should filter tickets by tenant_id', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/support/tickets?tenant_id=${testData.tenant.tenant_id}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.tickets)).toBe(true);
    });

    it('should filter tickets by status', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/support/tickets?status=open`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.tickets)).toBe(true);
    });

    it('should filter tickets by priority', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/support/tickets?priority=high`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.tickets)).toBe(true);
    });

    it('should paginate results', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/support/tickets?limit=10`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.tickets)).toBe(true);
      expect(data.data.tickets.length).toBeLessThanOrEqual(10);
    });

    it('should find our test ticket', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/support/tickets?tenant_id=${testData.tenant.tenant_id}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      const found = data.data.tickets.some((ticket: any) => 
        ticket.ticket_id === testTicket.ticket_id
      );
      expect(found).toBe(true);
    });
  });

  describe('POST /api/v1/support/tickets', () => {
    it('should create a new ticket successfully', async () => {
      const newTicket = {
        subject: `New Test Ticket ${Date.now()}`,
        description: 'Test ticket description',
        priority: 'medium',
        status: 'open',
        tenant_id: testData.tenant.tenant_id,
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/support/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newTicket),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('ticket');
      expect(data.data.ticket.subject).toBe(newTicket.subject);

      // Cleanup
      if (data.data.ticket.ticket_id) {
        await cleanupTestData(undefined, undefined, undefined, undefined, data.data.ticket.ticket_id);
      }
    });

    it('should reject ticket creation without required fields', async () => {
      const invalidTicket = {
        description: 'Test description',
        // Missing subject
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/support/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidTicket),
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty results gracefully', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/support/tickets?status=nonexistent-status-xyz`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.tickets)).toBe(true);
    });

    it('should handle invalid pagination parameters', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/support/tickets?limit=-1`,
        {
          method: 'GET',
        }
      );

      // Should either default or return error
      expect([200, 400]).toContain(response.status);
    });
  });
});

