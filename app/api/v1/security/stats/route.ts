import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/security/stats
 * Get security statistics
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check if user is admin
    const { data: adminUser } = await supabase
      .from('system_admin_users')
      .select('role')
      .eq('admin_id', user.id)
      .single()

    if (!adminUser || !['admin', 'manager'].includes(adminUser.role)) {
      return ApiErrors.FORBIDDEN('Forbidden')
    }

    const searchParams = request.nextUrl.searchParams
    const hours = parseInt(searchParams.get('hours') || '24')

    const since = new Date(Date.now() - hours * 60 * 60 * 1000)

    // Get total threats
    const { count: totalThreats } = await adminSupabase
      .from('security_llm_threat_events')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', since.toISOString())

    // Get blocked threats
    const { count: blockedThreats } = await adminSupabase
      .from('security_llm_threat_events')
      .select('*', { count: 'exact', head: true })
      .eq('blocked', true)
      .gte('created_at', since.toISOString())

    // Get rate limit violations
    const { count: violations } = await adminSupabase
      .from('security_llm_rate_limit_violations')
      .select('*', { count: 'exact', head: true })
      .eq('blocked', true)
      .gte('violation_timestamp', since.toISOString())

    // Get high threat scores
    const { count: highThreatScore } = await adminSupabase
      .from('security_llm_input_logs')
      .select('*', { count: 'exact', head: true })
      .gte('threat_score', 60)
      .gte('created_at', since.toISOString())

    return NextResponse.json({
      stats: {
        totalThreats: totalThreats || 0,
        blockedThreats: blockedThreats || 0,
        rateLimitViolations: violations || 0,
        highThreatScore: highThreatScore || 0
      }
    })
  } catch (error: any) {
    logger.error('Error getting security stats:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

