/**
 * Integration tests for Leads API
 */

import { describe, it, expect } from '@jest/globals'

describe('Leads API', () => {
  const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  describe('GET /api/v1/leads', () => {
    it('should return leads list', async () => {
      const response = await fetch(`${API_BASE}/api/v1/leads`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      expect(data).toHaveProperty('leads')
      expect(Array.isArray(data.leads)).toBe(true)
    })

    it('should filter by stage', async () => {
      const response = await fetch(`${API_BASE}/api/v1/leads?stage=qualified`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      data.leads.forEach((lead: any) => {
        expect(lead.pipeline_stage).toBe('qualified')
      })
    })
  })

  describe('POST /api/v1/leads', () => {
    it('should create a new lead', async () => {
      const newLead = {
        first_name: 'Test',
        last_name: 'Lead',
        email: 'lead@example.com',
        phone: '+1234567890',
        pipeline_stage: 'new',
      }

      const response = await fetch(`${API_BASE}/api/v1/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLead),
      })

      expect(response.status).toBe(201)
      
      const data = await response.json()
      expect(data).toHaveProperty('lead')
    })
  })

  describe('PATCH /api/v1/leads/[id]', () => {
    it('should update lead stage', async () => {
      // First create a lead
      const createResponse = await fetch(`${API_BASE}/api/v1/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: 'Test',
          last_name: 'Lead',
          email: 'testlead@example.com',
          pipeline_stage: 'new',
        }),
      })

      const createData = await createResponse.json()
      const leadId = createData.lead.lead_id || createData.lead.id

      // Then update it
      const updateResponse = await fetch(`${API_BASE}/api/v1/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: 'qualified' }),
      })

      expect(updateResponse.status).toBe(200)
      
      const updateData = await updateResponse.json()
      expect(updateData.lead.pipeline_stage).toBe('qualified')
    })
  })
})

