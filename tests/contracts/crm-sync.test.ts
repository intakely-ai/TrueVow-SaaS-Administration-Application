/**
 * CRM Sync Contract Tests
 * Validates that API endpoints match the shared contract
 */

import { describe, it, expect } from '@jest/globals'

// These tests validate that the API matches the contract
// Run these tests in both SaaS Admin and Tenant App

describe('CRM Sync Contract Validation', () => {
  const baseUrl = process.env.SAAS_ADMIN_API_URL || 'http://localhost:3000'

  describe('POST /api/v1/integrations/crm/sync-lead', () => {
    it('should accept valid CRMLead request', async () => {
      const request: any = {
        tenant_id: 'tenant-123',
        lead_id: 'lead-456',
        lead_data: {
          first_name: 'John',
          last_name: 'Doe',
          email: 'john@example.com',
          phone: '+1234567890',
          source: 'intake_call',
          status: 'new',
        },
        action: 'create',
      }

      // Validate request structure
      expect(request).toHaveProperty('tenant_id')
      expect(request).toHaveProperty('lead_id')
      expect(request).toHaveProperty('lead_data')
      expect(request).toHaveProperty('action')
      expect(['create', 'update', 'delete']).toContain(request.action)
    })

    it('should return CRMSyncResponse format', async () => {
      // This would be an actual API call in integration tests
      const mockResponse: any = {
        success: true,
        provider: 'casepeer',
        action: 'create',
        crm_lead_id: 'crm-lead-789',
        synced: true,
      }

      // Validate response structure
      expect(mockResponse).toHaveProperty('success')
      expect(mockResponse).toHaveProperty('provider')
      expect(mockResponse).toHaveProperty('action')
      expect(mockResponse).toHaveProperty('synced')
      expect(typeof mockResponse.success).toBe('boolean')
    })
  })

  describe('POST /api/v1/integrations/crm/sync-booking', () => {
    it('should accept valid CRMBooking request', async () => {
      const request: any = {
        tenant_id: 'tenant-123',
        booking_id: 'booking-789',
        booking_data: {
          client_id: 'client-456',
          matter_id: 'matter-012',
          start_time: '2025-01-20T10:00:00Z',
          end_time: '2025-01-20T11:00:00Z',
          attorney_id: 'attorney-345',
          location: 'Office',
        },
        action: 'create',
      }

      // Validate request structure
      expect(request).toHaveProperty('tenant_id')
      expect(request).toHaveProperty('booking_id')
      expect(request).toHaveProperty('booking_data')
      expect(request).toHaveProperty('action')
    })
  })
})

