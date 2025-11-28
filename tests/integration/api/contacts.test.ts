/**
 * Integration tests for Contacts API
 * 
 * Run with: npm test -- tests/integration/api/contacts.test.ts
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'

describe('Contacts API', () => {
  const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  beforeAll(() => {
    // Setup test data if needed
  })

  afterAll(() => {
    // Cleanup test data if needed
  })

  describe('GET /api/v1/contacts', () => {
    it('should return contacts list', async () => {
      const response = await fetch(`${API_BASE}/api/v1/contacts`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      expect(data).toHaveProperty('contacts')
      expect(Array.isArray(data.contacts)).toBe(true)
    })

    it('should filter by type', async () => {
      const response = await fetch(`${API_BASE}/api/v1/contacts?type=attorney`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      data.contacts.forEach((contact: any) => {
        expect(contact.type || contact.contact_type).toBe('attorney')
      })
    })

    it('should filter by status', async () => {
      const response = await fetch(`${API_BASE}/api/v1/contacts?status=active`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      data.contacts.forEach((contact: any) => {
        expect(contact.status).toBe('active')
      })
    })

    it('should search by query', async () => {
      const response = await fetch(`${API_BASE}/api/v1/contacts?search=test`)
      expect(response.status).toBe(200)
      
      const data = await response.json()
      expect(data).toHaveProperty('contacts')
    })
  })

  describe('POST /api/v1/contacts', () => {
    it('should create a new contact', async () => {
      const newContact = {
        first_name: 'Test',
        last_name: 'User',
        email: 'test@example.com',
        phone: '+1234567890',
        contact_type: 'attorney',
        status: 'active',
      }

      const response = await fetch(`${API_BASE}/api/v1/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newContact),
      })

      expect(response.status).toBe(201)
      
      const data = await response.json()
      expect(data).toHaveProperty('contact')
      expect(data.contact.first_name).toBe('Test')
      expect(data.contact.last_name).toBe('User')
    })

    it('should validate required fields', async () => {
      const response = await fetch(`${API_BASE}/api/v1/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })

      expect(response.status).toBe(400)
    })
  })
})

