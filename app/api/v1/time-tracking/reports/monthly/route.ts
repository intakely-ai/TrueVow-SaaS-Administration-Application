import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getMonthlyTimesheet } from '@/lib/security/timeTracking/timesheet'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/reports/monthly
 * Get monthly time tracking report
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
    const month = searchParams.get('month') // Format: YYYY-MM
    const year = searchParams.get('year')

    if (!month && !year) {
      // Default to current month
      const today = new Date()
      const summary = await getMonthlyTimesheet(user.id, today.getMonth() + 1, today.getFullYear())
      if (!summary) {
        throw ApiErrors.NOT_FOUND('Summary not found')
      }
      return createSuccessResponse({ summary  })
    }

    if (month) {
      const [yearStr, monthStr] = month.split('-')
      const summary = await getMonthlyTimesheet(user.id, parseInt(monthStr), parseInt(yearStr))
      if (!summary) {
        throw ApiErrors.NOT_FOUND('Summary not found')
      }
      return createSuccessResponse({ summary  })
    }

    if (year) {
      const today = new Date()
      const summary = await getMonthlyTimesheet(user.id, today.getMonth() + 1, parseInt(year))
      if (!summary) {
        throw ApiErrors.NOT_FOUND('Summary not found')
      }
      return createSuccessResponse({ summary  })
    }

    throw ApiErrors.BAD_REQUEST('Invalid parameters')
  } catch (error: any) {
    logger.error('Error getting monthly report:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

