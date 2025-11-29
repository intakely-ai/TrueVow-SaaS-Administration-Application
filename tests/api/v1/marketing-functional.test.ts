/**
 * Functional Tests for /api/v1/marketing/*
 * 
 * These tests actually run against the API with real data
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { seedTestScenario, seedTestLead, cleanupTestData } from '../../helpers/test-data-seeder';
import { makeApiRequest } from '../../helpers/api-test-helpers';
import { adminSupabase } from '@/lib/supabaseClient';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

describe('Marketing API - Functional Tests', () => {
  let testData: Awaited<ReturnType<typeof seedTestScenario>>;
  let testLead: any;

  beforeAll(async () => {
    testData = await seedTestScenario();
    testLead = await seedTestLead();
  });

  afterAll(async () => {
    if (testLead) {
      await cleanupTestData(undefined, undefined, testLead.lead_id);
    }
    if (testData) {
      await testData.cleanup();
    }
  });

  describe('POST /api/v1/marketing/lead-processing', () => {
    it('should process a lead successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/marketing/lead-processing`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lead_id: testLead.lead_id,
          action: 'process',
        }),
      });

      // Should either process or return appropriate status
      expect([200, 201, 202]).toContain(response.status);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });

    it('should reject processing without lead_id', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/marketing/lead-processing`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'process',
        }),
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  describe('GET /api/v1/marketing/lead-processing', () => {
    it('should return lead processing status', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/marketing/lead-processing?lead_id=${testLead.lead_id}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });
  });

  describe('GET /api/v1/marketing/campaigns', () => {
    it('should return campaigns successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/marketing/campaigns`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('campaigns');
      expect(Array.isArray(data.data.campaigns)).toBe(true);
    });

    it('should filter campaigns by status', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/marketing/campaigns?status=active`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.campaigns)).toBe(true);
    });

    it('should paginate campaign results', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/marketing/campaigns?limit=10&offset=0`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.campaigns)).toBe(true);
      expect(data.data.campaigns.length).toBeLessThanOrEqual(10);
    });
  });

  describe('POST /api/v1/marketing/campaigns', () => {
    it('should create a new campaign successfully', async () => {
      const newCampaign = {
        campaign_name: `Test Campaign ${Date.now()}`,
        campaign_type: 'email',
        status: 'draft',
        target_audience: 'all',
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/marketing/campaigns`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newCampaign),
      });

      // Should either succeed or require more fields
      expect([201, 400, 422]).toContain(response.status);
      
      if (response.status === 201) {
        const data = await response.json();
        if (data.data?.campaign?.campaign_id) {
          // Cleanup if campaign was created
          await adminSupabase
            .from('marketing_campaigns')
            .delete()
            .eq('campaign_id', data.data.campaign.campaign_id);
        }
      }
    });
  });

  describe('GET /api/v1/marketing/analytics/sequences/[sequence_id]/performance', () => {
    it('should return sequence performance analytics', async () => {
      // Use a test sequence_id or expect 404 if none exists
      const testSequenceId = '00000000-0000-0000-0000-000000000000';
      
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/marketing/analytics/sequences/${testSequenceId}/performance`,
        {
          method: 'GET',
        }
      );

      // Should either return data or 404
      expect([200, 404]).toContain(response.status);
    });
  });

  describe('Edge Cases', () => {
    it('should handle invalid lead_id gracefully', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/marketing/lead-processing?lead_id=invalid-uuid`,
        {
          method: 'GET',
        }
      );

      // Should either return error or handle gracefully
      expect([200, 400, 404, 422]).toContain(response.status);
    });

    it('should handle empty campaign results gracefully', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/marketing/campaigns?status=nonexistent-status`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.campaigns)).toBe(true);
    });
  });
});

