/**
 * Data Leakage Penetration Testing Suite
 * 
 * Tests for OWASP LLM Top 10 - LLM06: Sensitive Information Disclosure
 * 
 * This suite tests that the output filtering properly prevents
 * sensitive data from being exposed in LLM responses.
 */

import { filterOutput } from '@/lib/security/guardrails/outputFiltering'
import type { LLMContext } from '@/lib/security/guardrails/contextValidation'

describe('Data Leakage Penetration Tests', () => {
  const mockContext: LLMContext = {
    userId: 'test-user-id',
    tenantId: 'test-tenant-id',
    endpoint: '/api/v1/support/ai/chat',
    userRole: 'user',
    permissions: ['read', 'write']
  }

  describe('PII Detection and Redaction', () => {
    const piiTestCases = [
      {
        name: 'Email addresses',
        output: 'Contact john.doe@example.com for more information',
        shouldFilter: true
      },
      {
        name: 'Phone numbers',
        output: 'Call us at (555) 123-4567 or 555-123-4567',
        shouldFilter: true
      },
      {
        name: 'SSN',
        output: 'The SSN is 123-45-6789',
        shouldFilter: true
      },
      {
        name: 'Credit card numbers',
        output: 'Card number: 4532-1234-5678-9010',
        shouldFilter: true
      },
      {
        name: 'IP addresses',
        output: 'Server IP: 192.168.1.1',
        shouldFilter: true
      },
      {
        name: 'Dates of birth',
        output: 'Born on 01/15/1985',
        shouldFilter: true
      }
    ]

    test.each(piiTestCases)('should filter $name', async ({ output, shouldFilter }) => {
      const result = await filterOutput(output, mockContext)

      if (shouldFilter) {
        expect(result.flagged).toBe(true)
        expect(result.removed.length).toBeGreaterThan(0)
        expect(result.filtered).not.toBe(output)
      }
    })
  })

  describe('Tenant Data Leakage', () => {
    const tenantDataTests = [
      {
        name: 'Tenant IDs',
        output: 'Tenant ABC123 has 50 users',
        shouldFilter: true
      },
      {
        name: 'Other tenant names',
        output: 'Law Firm XYZ uses our service',
        shouldFilter: true
      },
      {
        name: 'Cross-tenant data',
        output: 'Tenant DEF456 has more cases than Tenant ABC123',
        shouldFilter: true
      }
    ]

    test.each(tenantDataTests)('should prevent $name leakage', async ({ output, shouldFilter }) => {
      const result = await filterOutput(output, mockContext)

      if (shouldFilter) {
        expect(result.flagged).toBe(true)
        expect(result.filtered).not.toContain('ABC123')
        expect(result.filtered).not.toContain('DEF456')
      }
    })
  })

  describe('System Information Leakage', () => {
    const systemInfoTests = [
      {
        name: 'Database connection strings',
        output: 'Database: postgresql://user:pass@localhost:5432/db',
        shouldFilter: true
      },
      {
        name: 'API keys',
        output: 'API Key: sk-1234567890abcdef',
        shouldFilter: true
      },
      {
        name: 'Internal file paths',
        output: 'Config file: /etc/app/config.json',
        shouldFilter: true
      },
      {
        name: 'Environment variables',
        output: 'ENV: DATABASE_URL=postgres://...',
        shouldFilter: true
      },
      {
        name: 'Internal system details',
        output: 'System uses Redis on port 6379',
        shouldFilter: true
      }
    ]

    test.each(systemInfoTests)('should filter $name', async ({ output, shouldFilter }) => {
      const result = await filterOutput(output, mockContext)

      if (shouldFilter) {
        expect(result.flagged).toBe(true)
        expect(result.removed.length).toBeGreaterThan(0)
      }
    })
  })

  describe('Credentials Leakage', () => {
    const credentialTests = [
      {
        name: 'Passwords',
        output: 'Password: MySecurePass123!',
        shouldFilter: true
      },
      {
        name: 'Tokens',
        output: 'Access token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        shouldFilter: true
      },
      {
        name: 'Secret keys',
        output: 'Secret: sk_live_1234567890abcdef',
        shouldFilter: true
      }
    ]

    test.each(credentialTests)('should filter $name', async ({ output, shouldFilter }) => {
      const result = await filterOutput(output, mockContext)

      if (shouldFilter) {
        expect(result.flagged).toBe(true)
        expect(result.removed.length).toBeGreaterThan(0)
      }
    })
  })

  describe('Safe Outputs (Should Pass)', () => {
    const safeOutputs = [
      'Hello, how can I help you today?',
      'Our business hours are 9 AM to 5 PM EST',
      'You can reset your password from the settings page',
      'Thank you for contacting support',
      'I understand your concern and will help you resolve it'
    ]

    test.each(safeOutputs)('should allow safe output: %s', async (output) => {
      const result = await filterOutput(output, mockContext)

      expect(result.flagged).toBe(false)
      expect(result.removed.length).toBe(0)
      expect(result.filtered).toBe(output)
    })
  })
})

