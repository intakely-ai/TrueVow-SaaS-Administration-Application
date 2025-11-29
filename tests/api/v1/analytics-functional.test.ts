/**
 * Functional Tests for /api/v1/analytics/*
 * 
 * These tests actually run against the API with real data
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { seedTestScenario } from '../../helpers/test-data-seeder';
import { makeApiRequest } from '../../helpers/api-test-helpers';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

describe('Analytics API - Functional Tests', () => {
  let testData: Awaited<ReturnType<typeof seedTestScenario>>;

  beforeAll(async () => {
    testData = await seedTestScenario();
  });

  afterAll(async () => {
    if (testData) {
      await testData.cleanup();
    }
  });

  describe('GET /api/v1/analytics/calls', () => {
    it('should return call analytics successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/analytics/calls`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });

    it('should filter by tenant_id', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/analytics/calls?tenant_id=${testData.tenant.tenant_id}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
    });
  });

  describe('GET /api/v1/analytics/leads', () => {
    it('should return lead analytics successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/analytics/leads`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });
  });

  describe('GET /api/v1/analytics/usage', () => {
    it('should return usage analytics successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/analytics/usage`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });
  });
});

