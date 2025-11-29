/**
 * Functional Tests for /api/v1/time-tracking/*
 * 
 * These tests actually run against the API with real data
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { 
  seedTestScenario, 
  seedTestOutcome, 
  seedTestCalendarEntry, 
  seedTestSelfReportedTime,
  cleanupTestData 
} from '../../helpers/test-data-seeder';
import { makeApiRequest } from '../../helpers/api-test-helpers';
import { adminSupabase } from '@/lib/supabaseClient';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

describe('Time Tracking API - Functional Tests', () => {
  let testData: Awaited<ReturnType<typeof seedTestScenario>>;
  let testOutcome: any;
  let testCalendarEntry: any;
  let testSelfReportedTime: any;

  beforeAll(async () => {
    testData = await seedTestScenario();
    
    // Seed time tracking data with user_id
    testOutcome = await seedTestOutcome({ user_id: testData.user.id });
    testCalendarEntry = await seedTestCalendarEntry({ user_id: testData.user.id });
    testSelfReportedTime = await seedTestSelfReportedTime({ user_id: testData.user.id });
  });

  afterAll(async () => {
    // Cleanup time tracking data
    if (testOutcome?.outcome_id) {
      await adminSupabase.from('system_outcome_tracking').delete().eq('outcome_id', testOutcome.outcome_id);
    }
    if (testCalendarEntry?.entry_id) {
      await adminSupabase.from('system_calendar_time_entries').delete().eq('entry_id', testCalendarEntry.entry_id);
    }
    if (testSelfReportedTime?.entry_id) {
      await adminSupabase.from('system_self_reported_time').delete().eq('entry_id', testSelfReportedTime.entry_id);
    }
    if (testData) {
      await testData.cleanup();
    }
  });

  describe('GET /api/v1/time-tracking/unified', () => {
    it('should return unified time summary for today', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/unified`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('summary');
    });

    it('should return unified time summary for specific date', async () => {
      const today = new Date().toISOString().split('T')[0];
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/time-tracking/unified?date=${today}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });

    it('should return unified time summary for date range', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      const endDate = new Date();

      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/time-tracking/unified?start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
    });
  });

  describe('GET /api/v1/time-tracking/outcomes', () => {
    it('should return outcomes successfully', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/outcomes`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('outcomes');
      expect(Array.isArray(data.data.outcomes)).toBe(true);
    });

    it('should filter outcomes by status', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/time-tracking/outcomes?status=in_progress`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.outcomes)).toBe(true);
    });

    it('should filter at-risk outcomes', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/time-tracking/outcomes?at_risk=true`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data.data.outcomes)).toBe(true);
    });
  });

  describe('POST /api/v1/time-tracking/outcomes', () => {
    it('should create a new outcome successfully', async () => {
      const today = new Date();
      const endDate = new Date(today);
      endDate.setDate(endDate.getDate() + 7);

      const newOutcome = {
        outcomeType: 'ticket_resolved',
        outcomeTitle: `New Test Outcome ${Date.now()}`,
        outcomeDescription: 'Test outcome description',
        targetValue: 10,
        windowStartDate: today.toISOString().split('T')[0],
        windowEndDate: endDate.toISOString().split('T')[0],
        priority: 'high',
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/outcomes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newOutcome),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('outcome');
      expect(data.data.outcome.outcome_title).toBe(newOutcome.outcomeTitle);

      // Cleanup
      if (data.data.outcome.outcome_id) {
        await adminSupabase.from('system_outcome_tracking').delete().eq('outcome_id', data.data.outcome.outcome_id);
      }
    });

    it('should reject outcome creation without required fields', async () => {
      const invalidOutcome = {
        outcomeDescription: 'Test description',
        // Missing required fields
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/outcomes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidOutcome),
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  describe('GET /api/v1/time-tracking/calendar', () => {
    it('should return calendar entries for date range', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 7);

      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/time-tracking/calendar?start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}`,
        {
          method: 'GET',
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('entries');
      expect(Array.isArray(data.data.entries)).toBe(true);
    });

    it('should reject request without date range', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/calendar`, {
        method: 'GET',
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  describe('POST /api/v1/time-tracking/calendar', () => {
    it('should create a new calendar entry successfully', async () => {
      const startTime = new Date();
      const endTime = new Date(startTime);
      endTime.setHours(endTime.getHours() + 1);

      const newEntry = {
        eventTitle: `New Calendar Event ${Date.now()}`,
        eventDescription: 'Test calendar event',
        eventType: 'sales_call',
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/calendar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newEntry),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('entry');
      expect(data.data.entry.event_title).toBe(newEntry.eventTitle);

      // Cleanup
      if (data.data.entry.entry_id) {
        await adminSupabase.from('system_calendar_time_entries').delete().eq('entry_id', data.data.entry.entry_id);
      }
    });

    it('should reject calendar entry creation without required fields', async () => {
      const invalidEntry = {
        eventDescription: 'Test description',
        // Missing required fields
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/calendar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidEntry),
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data).toHaveProperty('error');
    });
  });

  describe('GET /api/v1/time-tracking/self-reported', () => {
    it('should return self-reported time entries', async () => {
      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/self-reported`, {
        method: 'GET',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('entries');
      expect(Array.isArray(data.data.entries)).toBe(true);
    });
  });

  describe('POST /api/v1/time-tracking/self-reported', () => {
    it('should create a new self-reported time entry successfully', async () => {
      const today = new Date();
      const startTime = new Date(today);
      startTime.setHours(9, 0, 0, 0);
      const endTime = new Date(startTime);
      endTime.setHours(10, 0, 0, 0);

      const newEntry = {
        entryDate: today.toISOString().split('T')[0],
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        durationMinutes: 60,
        activityType: 'research',
        activityDescription: `Test self-reported time ${Date.now()}`,
      };

      const response = await makeApiRequest(`${BASE_URL}/api/v1/time-tracking/self-reported`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newEntry),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('data');
      expect(data.data).toHaveProperty('entry');
      expect(data.data.entry.activity_type).toBe(newEntry.activityType);

      // Cleanup
      if (data.data.entry.entry_id) {
        await adminSupabase.from('system_self_reported_time').delete().eq('entry_id', data.data.entry.entry_id);
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle invalid date formats gracefully', async () => {
      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/time-tracking/unified?date=invalid-date`,
        {
          method: 'GET',
        }
      );

      // Should either return error or handle gracefully
      expect([200, 400, 422]).toContain(response.status);
    });

    it('should handle overlapping date ranges', async () => {
      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() - 1); // End before start

      const response = await makeApiRequest(
        `${BASE_URL}/api/v1/time-tracking/calendar?start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}`,
        {
          method: 'GET',
        }
      );

      // Should either return error or handle gracefully
      expect([200, 400, 422]).toContain(response.status);
    });
  });
});

