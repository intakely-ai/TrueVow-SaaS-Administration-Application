import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/reports/daily
 * Get daily time tracking report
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
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!startDate || !endDate) {
      throw ApiErrors.BAD_REQUEST('Missing required query params: start_date, end_date')
    }

    // Get daily summaries
    const { data: summaries, error } = await adminSupabase
      .from('system_unified_time_summary')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })

    if (error) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    // Calculate totals
    const totals = summaries?.reduce((acc, summary) => {
      acc.activityTime += summary.activity_time_minutes || 0
      acc.calendarTime += summary.calendar_time_minutes || 0
      acc.selfReportedTime += summary.self_reported_time_minutes || 0
      acc.totalTime += summary.total_time_minutes || 0
      acc.outcomesCompleted += summary.outcomes_completed || 0
      return acc
    }, {
      activityTime: 0,
      calendarTime: 0,
      selfReportedTime: 0,
      totalTime: 0,
      outcomesCompleted: 0
    }) || {
      activityTime: 0,
      calendarTime: 0,
      selfReportedTime: 0,
      totalTime: 0,
      outcomesCompleted: 0
    }

    return NextResponse.json({
      summaries: summaries || [],
      totals: {
        activityTimeHours: totals.activityTime / 60,
        calendarTimeHours: totals.calendarTime / 60,
        selfReportedTimeHours: totals.selfReportedTime / 60,
        totalTimeHours: totals.totalTime / 60,
        outcomesCompleted: totals.outcomesCompleted
      }
    })
  } catch (error: any) {
    logger.error('Error getting daily report:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

