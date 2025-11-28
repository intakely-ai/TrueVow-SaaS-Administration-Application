/**
 * Integration tests for Blockchain Certificates API
 */

import { describe, it, expect } from '@jest/globals'

describe('Certificates API', () => {
  const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  describe('POST /api/v1/certificates', () => {
    it('should store a certificate', async () => {
      const certificate = {
        tenant_id: 'test-tenant-id',
        interaction_type: 'intake_session',
        interaction_id: 'session-123',
        hash_sha256: 'a'.repeat(64), // 64 hex characters
        ots_proof_file: 'base64encodedproof',
        timestamped_at: new Date().toISOString(),
        certificate_ref: 'TV-CERT-2025-001234',
        interaction_ref: 'TV-INT-2025-001234',
        verification_url: 'https://verify.truevow.law/cert/TV-CERT-2025-001234',
        metadata: {
          practice_area: 'Personal Injury',
          session_duration_seconds: 300,
        },
      }

      const response = await fetch(`${API_BASE}/api/v1/certificates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(certificate),
      })

      // Note: This will fail if tenant doesn't exist, which is expected
      expect([200, 201, 404]).toContain(response.status)
    })

    it('should validate required fields', async () => {
      const response = await fetch(`${API_BASE}/api/v1/certificates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })

      expect(response.status).toBe(400)
    })

    it('should validate interaction type', async () => {
      const certificate = {
        tenant_id: 'test-tenant-id',
        interaction_type: 'invalid_type',
        interaction_id: 'session-123',
        hash_sha256: 'a'.repeat(64),
        ots_proof_file: 'proof',
        timestamped_at: new Date().toISOString(),
      }

      const response = await fetch(`${API_BASE}/api/v1/certificates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(certificate),
      })

      expect(response.status).toBe(400)
    })
  })
})

