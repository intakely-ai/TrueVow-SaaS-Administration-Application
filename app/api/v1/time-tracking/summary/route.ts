import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getDailyTimeSummary } from '@/lib/security/timeTracking/timeTracker'
import { getUnifiedTimeSummary, getUnifiedTimeSummaryRange } from '@/lib/security/timeTracking/unifiedTime'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/summary
 * Get time tracking summary for current user
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const searchParams = request.nextUrl.searchParams
    const date = searchParams.get('date')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    // Single date
    if (date) {
      const summary = await getDailyTimeSummary(user.id, new Date(date))
      if (!summary) {
        throw ApiErrors.NOT_FOUND('Summary not found')
      }
      return createSuccessResponse({ summary  })
    }

    // Date range
    if (startDate && endDate) {
      const summaries = await getUnifiedTimeSummaryRange(
        user.id,
        new Date(startDate),
        new Date(endDate)
      )
      return createSuccessResponse({ summaries  })
    }

    // Default: today
    const summary = await getDailyTimeSummary(user.id)
    if (!summary) {
      throw ApiErrors.NOT_FOUND('Summary not found')
    }
    return createSuccessResponse({ summary  })
  } catch (error: any) {
    logger.error('Error getting time tracking summary:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

