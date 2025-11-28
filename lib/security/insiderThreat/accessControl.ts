/**
 * Access Control for Insider Threat Protection
 * 
 * Deterministic access control - NOT LLM-powered
 * Enforces data access rules and prevents unauthorized access
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface AccessControlResult {
  allowed: boolean
  reason?: string
  requiresApproval: boolean
  approvalRequestId?: string
  limits?: {
    maxRecords?: number
    maxExports?: number
    maxDownloads?: number
  }
}

export interface AccessRequest {
  userId: string
  userRole: string
  resourceType: string
  action: 'read' | 'write' | 'delete' | 'export' | 'download'
  tenantId?: string
  recordCount?: number
  ipAddress?: string
}

/**
 * Check if user has access to resource
 */
export async function checkAccess(request: AccessRequest): Promise<AccessControlResult> {
  try {
    // 1. Get applicable access rules
    const { data: rules, error } = await adminSupabase
      .from('security_data_access_rules')
      .select('*')
      .eq('is_active', true)
      .or(`user_role.eq.${request.userRole},user_id.eq.${request.userId},user_role.is.null`)
      .eq('resource_type', request.resourceType === '*' ? '*' : request.resourceType)
      .order('priority', { ascending: true })

    if (error) {
      console.error('Error fetching access rules:', error)
      // Fail secure - deny access if rules can't be fetched
      return {
        allowed: false,
        reason: 'Access control error',
        requiresApproval: false
      }
    }

    // 2. Find most specific matching rule
    const matchingRule = findMatchingRule(rules || [], request)

    if (!matchingRule) {
      // No rule found - deny by default
      return {
        allowed: false,
        reason: 'No access rule found',
        requiresApproval: false
      }
    }

    // 3. Check access level
    if (matchingRule.access_level === 'none') {
      return {
        allowed: false,
        reason: 'Access denied by rule',
        requiresApproval: false
      }
    }

    // 4. Check if action is allowed
    const actionAllowed = isActionAllowed(matchingRule.access_level, request.action)
    if (!actionAllowed) {
      return {
        allowed: false,
        reason: `Action '${request.action}' not allowed for access level '${matchingRule.access_level}'`,
        requiresApproval: false
      }
    }

    // 5. Check tenant restrictions
    if (request.tenantId) {
      const tenantAllowed = checkTenantAccess(matchingRule, request.tenantId)
      if (!tenantAllowed) {
        return {
          allowed: false,
          reason: 'Access denied for this tenant',
          requiresApproval: false
        }
      }
    }

    // 6. Check IP restrictions
    if (request.ipAddress) {
      const ipAllowed = checkIPAccess(matchingRule, request.ipAddress)
      if (!ipAllowed) {
        return {
          allowed: false,
          reason: 'Access denied from this IP address',
          requiresApproval: false
        }
      }
    }

    // 7. Check time restrictions
    const timeAllowed = checkTimeRestrictions(matchingRule)
    if (!timeAllowed) {
      return {
        allowed: false,
        reason: 'Access denied outside allowed hours',
        requiresApproval: false
      }
    }

    // 8. Check if approval is required
    const requiresApproval = checkApprovalRequired(matchingRule, request.action)

    // 9. Check limits
    const limits = {
      maxRecords: matchingRule.max_records_per_query,
      maxExports: matchingRule.max_exports_per_day,
      maxDownloads: matchingRule.max_downloads_per_day
    }

    // 10. Check if limits are exceeded
    if (request.recordCount && limits.maxRecords && request.recordCount > limits.maxRecords) {
      return {
        allowed: false,
        reason: `Record count (${request.recordCount}) exceeds limit (${limits.maxRecords})`,
        requiresApproval: false
      }
    }

    return {
      allowed: true,
      requiresApproval,
      limits
    }
  } catch (error) {
    console.error('Error in checkAccess:', error)
    // Fail secure
    return {
      allowed: false,
      reason: 'Access control error',
      requiresApproval: false
    }
  }
}

/**
 * Find most specific matching rule
 */
function findMatchingRule(rules: any[], request: AccessRequest): any {
  // Sort by specificity: user_id > user_role > resource_type
  const sorted = rules.sort((a, b) => {
    // User-specific rules first
    if (a.user_id && a.user_id === request.userId && !b.user_id) return -1
    if (b.user_id && b.user_id === request.userId && !a.user_id) return 1
    
    // Role-specific rules next
    if (a.user_role && a.user_role === request.userRole && !b.user_role) return -1
    if (b.user_role && b.user_role === request.userRole && !a.user_role) return 1
    
    return 0
  })

  return sorted[0] || null
}

/**
 * Check if action is allowed for access level
 */
function isActionAllowed(accessLevel: string, action: string): boolean {
  const actionHierarchy: Record<string, string[]> = {
    'read': ['read'],
    'write': ['read', 'write'],
    'delete': ['read', 'write', 'delete'],
    'export': ['read', 'export'],
    'none': []
  }

  return actionHierarchy[accessLevel]?.includes(action) || false
}

/**
 * Check tenant access
 */
function checkTenantAccess(rule: any, tenantId: string): boolean {
  // Check blocked tenants
  if (rule.blocked_tenants && Array.isArray(rule.blocked_tenants) && rule.blocked_tenants.includes(tenantId)) {
    return false
  }

  // Check allowed tenants (empty array = all allowed)
  if (rule.allowed_tenants && Array.isArray(rule.allowed_tenants) && rule.allowed_tenants.length > 0) {
    return rule.allowed_tenants.includes(tenantId)
  }

  return true
}

/**
 * Check IP access
 */
function checkIPAccess(rule: any, ipAddress: string): boolean {
  // Check blacklist
  if (rule.ip_blacklist && Array.isArray(rule.ip_blacklist) && rule.ip_blacklist.includes(ipAddress)) {
    return false
  }

  // Check whitelist (empty array = all allowed)
  if (rule.ip_whitelist && Array.isArray(rule.ip_whitelist) && rule.ip_whitelist.length > 0) {
    return rule.ip_whitelist.includes(ipAddress)
  }

  return true
}

/**
 * Check time restrictions
 */
function checkTimeRestrictions(rule: any): boolean {
  if (!rule.time_restrictions || Object.keys(rule.time_restrictions).length === 0) {
    return true // No restrictions
  }

  const now = new Date()
  const currentHour = now.getHours()

  if (rule.time_restrictions.allowed_hours && Array.isArray(rule.time_restrictions.allowed_hours)) {
    return rule.time_restrictions.allowed_hours.includes(currentHour)
  }

  return true
}

/**
 * Check if approval is required
 */
function checkApprovalRequired(rule: any, action: string): boolean {
  if (!rule.requires_approval) {
    return false
  }

  if (!rule.approval_required_for) {
    return true // Approval required for all actions
  }

  if (rule.approval_required_for === 'all') {
    return true
  }

  return rule.approval_required_for === action
}

