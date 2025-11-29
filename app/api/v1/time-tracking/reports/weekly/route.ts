import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getWeeklyTimesheet } from '@/lib/security/timeTracking/timesheet'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/reports/weekly
 * Get weekly time tracking report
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
    const weekStart = searchParams.get('week_start')

    if (!weekStart) {
      // Default to current week
      const today = new Date()
      const dayOfWeek = today.getDay()
      const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1) // Monday
      const monday = new Date(today.setDate(diff))
      monday.setHours(0, 0, 0, 0)
      
      const summary = await getWeeklyTimesheet(user.id, monday)
      if (!summary) {
        throw ApiErrors.NOT_FOUND('Summary not found')
      }
      return createSuccessResponse({ summary  })
    }

    const summary = await getWeeklyTimesheet(user.id, new Date(weekStart))
    if (!summary) {
      throw ApiErrors.NOT_FOUND('Summary not found')
    }
    return createSuccessResponse({ summary  })
  } catch (error: any) {
    logger.error('Error getting weekly report:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

