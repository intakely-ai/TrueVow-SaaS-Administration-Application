/**
 * Integration tests for Tenants API
 */

import { describe, it, expect } from '@jest/globals'

describe('Tenants API', () => {
  const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  describe('GET /api/v1/tenants', () => {
    it('should return tenants list', async () => {
      const response = await fetch(`${API_BASE}/api/v1/tenants`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      expect(data).toHaveProperty('tenants')
      expect(Array.isArray(data.tenants)).toBe(true)
    })

    it('should include subscription and usage data', async () => {
      const response = await fetch(`${API_BASE}/api/v1/tenants`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      if (data.tenants.length > 0) {
        const tenant = data.tenants[0]
        expect(tenant).toHaveProperty('planName')
        expect(tenant).toHaveProperty('currentMonthCalls')
        expect(tenant).toHaveProperty('currentMonthBookings')
      }
    })
  })

  describe('GET /api/v1/tenants/{tenant_id}/config', () => {
    it('should return tenant configuration', async () => {
      // First get a tenant ID
      const tenantsResponse = await fetch(`${API_BASE}/api/v1/tenants`)
      const tenantsData = await tenantsResponse.json()
      
      if (tenantsData.tenants.length > 0) {
        const tenantId = tenantsData.tenants[0].tenantId
        
        const response = await fetch(`${API_BASE}/api/v1/tenants/${tenantId}/config`)
        expect(response.status).toBe(200)
        
        const data = await response.json()
        expect(data).toHaveProperty('tenant_id')
        expect(data).toHaveProperty('plan')
        expect(data).toHaveProperty('integrations')
        expect(data).toHaveProperty('compliance')
        expect(data).toHaveProperty('voice')
        expect(data).toHaveProperty('notifications')
      }
    })

    it('should return 404 for non-existent tenant', async () => {
      const response = await fetch(`${API_BASE}/api/v1/tenants/non-existent-id/config`)
      expect(response.status).toBe(404)
    })
  })

  describe('GET /api/v1/tenants/{tenant_id}/settings', () => {
    it('should return tenant settings', async () => {
      const tenantsResponse = await fetch(`${API_BASE}/api/v1/tenants`)
      const tenantsData = await tenantsResponse.json()
      
      if (tenantsData.tenants.length > 0) {
        const tenantId = tenantsData.tenants[0].tenantId
        
        const response = await fetch(`${API_BASE}/api/v1/tenants/${tenantId}/settings`)
        expect(response.status).toBe(200)
        
        const data = await response.json()
        expect(data).toHaveProperty('firmName')
        expect(data).toHaveProperty('planName')
      }
    })
  })
})

