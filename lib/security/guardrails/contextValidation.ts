/**
 * Context Validation
 * 
 * Validates context before processing LLM requests to ensure security and isolation
 */

import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'

export interface LLMContext {
  userId?: string
  tenantId?: string
  endpoint: string
  ipAddress?: string
  userAgent?: string
}

export interface ContextValidationResult {
  valid: boolean
  authorized: boolean
  errors: string[]
  warnings: string[]
}

/**
 * Validate context for LLM request
 */
export async function validateContext(
  context: LLMContext
): Promise<ContextValidationResult> {
  const errors: string[] = []
  const warnings: string[] = []

  // 1. Verify user authentication
  if (!context.userId) {
    try {
      const user = await getCurrentUser()
      if (!user) {
        errors.push('User not authenticated')
        return {
          valid: false,
          authorized: false,
          errors,
          warnings
        }
      }
      context.userId = user.id
    } catch (error) {
      errors.push('Authentication verification failed')
      return {
        valid: false,
        authorized: false,
        errors,
        warnings
      }
    }
  }

  // 2. Verify tenant isolation (if tenantId provided)
  if (context.tenantId) {
    const tenantValid = await verifyTenantAccess(context.userId, context.tenantId)
    if (!tenantValid.valid) {
      errors.push(...tenantValid.errors)
      return {
        valid: false,
        authorized: false,
        errors,
        warnings
      }
    }
  }

  // 3. Verify endpoint access
  const endpointValid = await verifyEndpointAccess(context.userId, context.endpoint)
  if (!endpointValid.valid) {
    errors.push(...endpointValid.errors)
    return {
      valid: false,
      authorized: false,
      errors,
      warnings
    }
  }

  // 4. Check for suspicious context patterns
  if (context.ipAddress) {
    const ipCheck = checkSuspiciousIP(context.ipAddress)
    if (ipCheck.suspicious) {
      warnings.push(...ipCheck.warnings)
    }
  }

  return {
    valid: errors.length === 0,
    authorized: errors.length === 0,
    errors,
    warnings
  }
}

/**
 * Verify user has access to tenant
 */
async function verifyTenantAccess(
  userId: string,
  tenantId: string
): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = []

  try {
    // Check if user is a system admin (they have access to all tenants)
    const { data: adminUser } = await adminSupabase
      .from('system_admin_users')
      .select('role')
      .eq('user_id', userId)
      .single()

    if (adminUser && ['super_admin', 'admin'].includes(adminUser.role)) {
      return { valid: true, errors: [] }
    }

    // Check if tenant exists and user has access
    const { data: tenant, error } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenantId)
      .single()

    if (error || !tenant) {
      errors.push('Tenant not found or access denied')
      return { valid: false, errors }
    }

    // Additional tenant access checks can be added here
    // For now, if tenant exists and user is authenticated, allow access

    return { valid: true, errors: [] }
  } catch (error) {
    errors.push('Tenant access verification failed')
    return { valid: false, errors }
  }
}

/**
 * Verify user has access to endpoint
 */
async function verifyEndpointAccess(
  userId: string,
  endpoint: string
): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = []

  try {
    // Check if user is a system admin (they have access to all endpoints)
    const { data: adminUser } = await adminSupabase
      .from('system_admin_users')
      .select('role')
      .eq('user_id', userId)
      .single()

    if (adminUser && ['super_admin', 'admin'].includes(adminUser.role)) {
      return { valid: true, errors: [] }
    }

    // Check endpoint-specific permissions
    // For now, allow access to all endpoints for authenticated users
    // In production, implement role-based endpoint access control

    return { valid: true, errors: [] }
  } catch (error) {
    errors.push('Endpoint access verification failed')
    return { valid: false, errors }
  }
}

/**
 * Check for suspicious IP patterns
 */
function checkSuspiciousIP(ipAddress: string): {
  suspicious: boolean
  warnings: string[]
} {
  const warnings: string[] = []

  // Check for localhost/private IPs (might indicate testing or internal access)
  if (ipAddress === '127.0.0.1' || ipAddress === '::1' || ipAddress.startsWith('192.168.') || ipAddress.startsWith('10.')) {
    warnings.push('Request from private IP address')
  }

  // Additional IP checks can be added here
  // - Check against known malicious IP lists
  // - Check for VPN/proxy patterns
  // - Check for geographic anomalies

  return {
    suspicious: warnings.length > 0,
    warnings
  }
}

