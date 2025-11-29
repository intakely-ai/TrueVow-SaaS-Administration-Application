import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/security/rate-limit-violations
 * Get recent rate limit violations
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
    const limit = parseInt(searchParams.get('limit') || '50')
    const hours = parseInt(searchParams.get('hours') || '24')

    const since = new Date(Date.now() - hours * 60 * 60 * 1000)

    const { data: violations, error } = await adminSupabase
      .from('security_llm_rate_limit_violations')
      .select('*')
      .eq('blocked', true)
      .gte('violation_timestamp', since.toISOString())
      .order('violation_timestamp', { ascending: false })
      .limit(limit)

    if (error) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ violations: violations || []  })
  } catch (error: any) {
    logger.error('Error getting violations:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

