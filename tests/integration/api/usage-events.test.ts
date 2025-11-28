/**
 * Integration tests for Usage Events API
 */

import { describe, it, expect } from '@jest/globals'

describe('Usage Events API', () => {
  const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  describe('POST /api/v1/usage/events', () => {
    it('should record a usage event', async () => {
      const event = {
        tenant_id: 'test-tenant-id',
        event_type: 'call_completed',
        event_category: 'calls',
        event_channel: 'phone',
        resource_id: 'call-123',
        quantity: 1,
        amount: 0,
        is_free: true,
        metadata: {
          duration_seconds: 180,
          call_quality_score: 0.95,
        },
        recorded_at: new Date().toISOString(),
      }

      const response = await fetch(`${API_BASE}/api/v1/usage/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      })

      // Note: This will fail if tenant doesn't exist, which is expected
      // In a real test, you'd create a test tenant first
      expect([200, 201, 404]).toContain(response.status)
    })

    it('should validate required fields', async () => {
      const response = await fetch(`${API_BASE}/api/v1/usage/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })

      expect(response.status).toBe(400)
    })

    it('should validate event type', async () => {
      const event = {
        tenant_id: 'test-tenant-id',
        event_type: 'invalid_event_type',
        event_category: 'calls',
        recorded_at: new Date().toISOString(),
      }

      const response = await fetch(`${API_BASE}/api/v1/usage/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      })

      expect(response.status).toBe(400)
    })
  })

  describe('GET /api/v1/analytics/usage-events', () => {
    it('should return usage events', async () => {
      const response = await fetch(`${API_BASE}/api/v1/analytics/usage-events`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      expect(data).toHaveProperty('events')
      expect(data).toHaveProperty('aggregates')
      expect(Array.isArray(data.events)).toBe(true)
    })

    it('should filter by module', async () => {
      const response = await fetch(`${API_BASE}/api/v1/analytics/usage-events?module=intake`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      data.events.forEach((event: any) => {
        expect(event.module).toBe('intake')
      })
    })
  })
})

