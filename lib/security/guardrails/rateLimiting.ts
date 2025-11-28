/**
 * Rate Limiting Enforcement
 * 
 * Deterministic rate limiting for LLM endpoints
 * NOT LLM-powered - Pure rule-based enforcement
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface RateLimitCheck {
  allowed: boolean
  remaining: number
  resetAt: number
  limit: number
  windowSeconds: number
  violationId?: string
}

export interface RateLimitViolation {
  violationId: string
  userId?: string
  tenantId?: string
  ipAddress?: string
  endpoint: string
  limitType: string
  limitValue: number
  actualValue: number
  blocked: boolean
  createdAt: string
}

/**
 * Check rate limit for a request
 */
export async function checkRateLimit(
  endpoint: string,
  userId?: string,
  tenantId?: string,
  ipAddress?: string
): Promise<RateLimitCheck> {
  try {
    // Get active rate limits for this endpoint
    const { data: rateLimits, error } = await adminSupabase
      .from('security_llm_rate_limits')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: true })

    if (error || !rateLimits || rateLimits.length === 0) {
      // No rate limits configured, allow request
      return {
        allowed: true,
        remaining: Infinity,
        resetAt: Date.now() + 3600000, // 1 hour default
        limit: Infinity,
        windowSeconds: 3600
      }
    }

    // Check each rate limit type
    for (const rateLimit of rateLimits) {
      const check = await checkSpecificRateLimit(
        rateLimit,
        endpoint,
        userId,
        tenantId,
        ipAddress
    )

      if (!check.allowed) {
        // Rate limit exceeded, log violation
        await logRateLimitViolation({
          endpoint,
          userId,
          tenantId,
          ipAddress,
          limitType: rateLimit.endpoint_pattern,
          limitValue: rateLimit.max_requests,
          actualValue: check.actualValue || rateLimit.max_requests + 1,
          windowSeconds: rateLimit.time_window_seconds
        })

        return {
          allowed: false,
          remaining: 0,
          resetAt: check.resetAt,
          limit: rateLimit.max_requests,
          windowSeconds: rateLimit.time_window_seconds,
          violationId: check.violationId
        }
      }
    }

    // All rate limits passed
    return {
      allowed: true,
      remaining: Infinity, // Will be calculated per limit type
      resetAt: Date.now() + 3600000,
      limit: Infinity,
      windowSeconds: 3600
    }
  } catch (error) {
    console.error('[Rate Limiting] Error checking rate limit:', error)
    // Fail open - allow request if rate limiting fails
    return {
      allowed: true,
      remaining: Infinity,
      resetAt: Date.now() + 3600000,
      limit: Infinity,
      windowSeconds: 3600
    }
  }
}

/**
 * Check a specific rate limit
 */
async function checkSpecificRateLimit(
  rateLimit: any,
  endpoint: string,
  userId?: string,
  tenantId?: string,
  ipAddress?: string
): Promise<RateLimitCheck & { actualValue?: number }> {
  const now = Date.now()
  const windowStart = now - (rateLimit.time_window_seconds * 1000)

  // Determine which identifier to use based on endpoint pattern
  let identifier: string | undefined
  let identifierType: 'user' | 'tenant' | 'ip' | 'global' = 'global'

  if (rateLimit.endpoint_pattern.includes('user') && userId) {
    identifier = userId
    identifierType = 'user'
  } else if (rateLimit.endpoint_pattern.includes('tenant') && tenantId) {
    identifier = tenantId
    identifierType = 'tenant'
  } else if (rateLimit.endpoint_pattern.includes('ip') && ipAddress) {
    identifier = ipAddress
    identifierType = 'ip'
  }

  // Count requests in the time window
  const { count, error } = await adminSupabase
    .from('security_llm_input_logs')
    .select('*', { count: 'exact', head: true })
    .eq('endpoint', endpoint)
    .gte('created_at', new Date(windowStart).toISOString())
    .lte('created_at', new Date(now).toISOString())

  // Apply identifier filter if applicable
  let query = adminSupabase
    .from('security_llm_input_logs')
    .select('*', { count: 'exact', head: true })
    .eq('endpoint', endpoint)
    .gte('created_at', new Date(windowStart).toISOString())
    .lte('created_at', new Date(now).toISOString())

  if (identifierType === 'user' && identifier) {
    query = query.eq('user_id', identifier)
  } else if (identifierType === 'tenant' && identifier) {
    query = query.eq('tenant_id', identifier)
  } else if (identifierType === 'ip' && identifier) {
    // IP address would need to be stored in input logs
    // For now, we'll use a simplified approach
  }

  const { count: requestCount, error: countError } = await query

  if (countError) {
    console.error('[Rate Limiting] Error counting requests:', countError)
    // Fail open
    return {
      allowed: true,
      remaining: rateLimit.max_requests,
      resetAt: now + (rateLimit.time_window_seconds * 1000),
      limit: rateLimit.max_requests,
      windowSeconds: rateLimit.time_window_seconds,
      actualValue: 0
    }
  }

  const actualCount = count || 0
  const remaining = Math.max(0, rateLimit.max_requests - actualCount)
  const allowed = actualCount < rateLimit.max_requests
  const resetAt = now + (rateLimit.time_window_seconds * 1000)

  return {
    allowed,
    remaining,
    resetAt,
    limit: rateLimit.max_requests,
    windowSeconds: rateLimit.time_window_seconds,
    actualValue: actualCount
  }
}

/**
 * Log rate limit violation
 */
async function logRateLimitViolation(violation: {
  endpoint: string
  userId?: string
  tenantId?: string
  ipAddress?: string
  limitType: string
  limitValue: number
  actualValue: number
  windowSeconds: number
}): Promise<string | null> {
  try {
    const { data, error } = await adminSupabase
      .from('security_llm_rate_limit_violations')
      .insert({
        endpoint: violation.endpoint,
        user_id: violation.userId,
        tenant_id: violation.tenantId,
        ip_address: violation.ipAddress,
        limit_type: violation.limitType,
        limit_value: violation.limitValue,
        actual_value: violation.actualValue,
        window_seconds: violation.windowSeconds,
        blocked: true,
        violation_timestamp: new Date().toISOString()
      })
      .select('violation_id')
      .single()

    if (error) {
      console.error('[Rate Limiting] Error logging violation:', error)
      return null
    }

    return data?.violation_id || null
  } catch (error) {
    console.error('[Rate Limiting] Error logging violation:', error)
    return null
  }
}

/**
 * Get rate limit status for a user/tenant/IP
 */
export async function getRateLimitStatus(
  endpoint: string,
  userId?: string,
  tenantId?: string,
  ipAddress?: string
): Promise<{
  limits: Array<{
    type: string
    limit: number
    remaining: number
    resetAt: number
    windowSeconds: number
  }>
  violations: number
}> {
  try {
    const { data: rateLimits } = await adminSupabase
      .from('security_llm_rate_limits')
      .select('*')
      .eq('is_active', true)

    if (!rateLimits || rateLimits.length === 0) {
      return { limits: [], violations: 0 }
    }

    const limits = []
    for (const rateLimit of rateLimits) {
      const check = await checkSpecificRateLimit(
        rateLimit,
        endpoint,
        userId,
        tenantId,
        ipAddress
      )
      limits.push({
        type: rateLimit.endpoint_pattern,
        limit: rateLimit.max_requests,
        remaining: check.remaining,
        resetAt: check.resetAt,
        windowSeconds: rateLimit.time_window_seconds
      })
    }

    // Get violation count in last 24 hours
    const { count: violations } = await adminSupabase
      .from('security_llm_rate_limit_violations')
      .select('*', { count: 'exact', head: true })
      .eq('endpoint', endpoint)
      .gte('violation_timestamp', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .eq('blocked', true)

    return {
      limits,
      violations: violations || 0
    }
  } catch (error) {
    console.error('[Rate Limiting] Error getting status:', error)
    return { limits: [], violations: 0 }
  }
}

