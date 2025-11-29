/**
 * Functional Tests for /api/v1/security/*
 * 
 * These tests actually run against the API with real data
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { seedTestScenario } from '../../helpers/test-data-seeder';
import { makeApiRequest } from '../../helpers/api-test-helpers';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

describe('Security API - Functional Tests', () => {
  let testData: Awaited<ReturnType<typeof seedTestScenario>>;

  beforeAll(async () => {
    testData = await seedTestScenario();
  });

  afterAll(async () => {
    if (testData) {
      await testData.cleanup();
    }
  });

  describe('GET /api/v1/security/stats', () => {
    it('should return security statistics successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/security/stats`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      // Stats might be empty initially, which is fine
    });

    it('should filter stats by date range', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      const endDate = new Date();

      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/stats?start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });
  });

  describe('GET /api/v1/security/threats', () => {
    it('should return threat events successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/security/threats`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('threats');
      expect(Array.isArray(data.data.threats)).toBe(true);
    });

    it('should filter threats by severity', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/threats?severity=high`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.threats)).toBe(true);
    });

    it('should filter threats by status', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/threats?status=active`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.threats)).toBe(true);
    });

    it('should paginate threat results', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/threats?limit=10&offset=0`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.threats)).toBe(true);
      expect(data.data.threats.length).toBeLessThanOrEqual(10);
    });
  });

  describe('GET /api/v1/security/rate-limit-violations', () => {
    it('should return rate limit violations successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/security/rate-limit-violations`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('violations');
      expect(Array.isArray(data.data.violations)).toBe(true);
    });

    it('should filter violations by user_id', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/rate-limit-violations?user_id=${testData.user.id}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.violations)).toBe(true);
    });

    it('should filter violations by date range', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      const endDate = new Date();

      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/rate-limit-violations?start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.violations)).toBe(true);
    });
  });

  describe('GET /api/v1/security/compliance/check', () => {
    it('should return compliance check results', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/security/compliance/check`, {
        method: 'GET',
      });

      // Should either return results or trigger a check
      expect([200, 201, 202]).toContain(response.status);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });
  });

  describe('GET /api/v1/security/audit/report', () => {
    it('should return audit report', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/security/audit/report`, {
        method: 'GET',
      });

      // Should either return report or trigger generation
      expect([200, 201, 202]).toContain(response.status);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });

    it('should generate audit report for date range', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      const endDate = new Date();

      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/audit/report?start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}`,
        {
          method: 'GET',
        }
      );

      expect([200, 201, 202]).toContain(response.status);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty threat results gracefully', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/threats?severity=nonexistent`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.threats)).toBe(true);
    });

    it('should handle invalid date formats in filters', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/stats?start_date=invalid-date`,
        {
          method: 'GET',
        }
      );

      // Should either return error or handle gracefully
      expect([200, 400, 422]).toContain(response.status);
    });

    it('should handle large limit values', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/security/threats?limit=10000`,
        {
          method: 'GET',
        }
      );

      // Should either cap at max or return error
      expect([200, 400]).toContain(response.status);
    });
  });
});

