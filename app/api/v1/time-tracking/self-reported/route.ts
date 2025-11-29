import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { createSelfReportedTime, getSelfReportedTime } from '@/lib/security/timeTracking/selfReported'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/self-reported
 * Get self-reported time entries for a date range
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
    const status = searchParams.get('status') as 'pending' | 'approved' | 'rejected' | undefined

    if (!startDate || !endDate) {
      throw ApiErrors.BAD_REQUEST('Missing required query params: start_date, end_date')
    }

    const entries = await getSelfReportedTime(
      user.id,
      new Date(startDate),
      new Date(endDate),
      status
    )

    return createSuccessResponse({ entries  })
  } catch (error: any) {
    logger.error('Error getting self-reported time:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/time-tracking/self-reported
 * Create a new self-reported time entry
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      entryDate,
      startTime,
      endTime,
      durationMinutes,
      activityType,
      activityDescription,
      relatedOutcomeId,
      relatedTenantId,
      relatedProjectId,
      isBillable,
      billableRate,
      notes
    } = body

    if (!entryDate || !startTime || !endTime || !durationMinutes || !activityType || !activityDescription) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: entryDate, startTime, endTime, durationMinutes, activityType, activityDescription')
    }

    const entry = await createSelfReportedTime(user.id, {
      entryDate,
      startTime,
      endTime,
      durationMinutes,
      activityType,
      activityDescription,
      relatedOutcomeId,
      relatedTenantId,
      relatedProjectId,
      isBillable,
      billableRate,
      notes
    })

    if (!entry) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ entry  }, 201)
  } catch (error: any) {
    logger.error('Error creating self-reported time entry:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

