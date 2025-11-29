import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/admin/health
 * Get system health check results
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const searchParams = request.nextUrl.searchParams
    const check_type = searchParams.get('check_type')
    const limit = parseInt(searchParams.get('limit') || '100')

    let query = adminSupabase
      .from('system_health_checks')
      .select('*')
      .order('checked_at', { ascending: false })
      .limit(limit)

    if (check_type) {
      query = query.eq('check_type', check_type)
    }

    const { data: checks, error } = await query

    if (error) {
      logger.error('Error fetching health checks:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ checks: checks || []  })
  } catch (error: any) {
    logger.error('Error fetching health checks:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

