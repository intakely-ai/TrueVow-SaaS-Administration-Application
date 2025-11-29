import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { createCalendarEntry, getCalendarEntries } from '@/lib/security/timeTracking/calendarTracking'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/calendar
 * Get calendar entries for a date range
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

    const entries = await getCalendarEntries(
      user.id,
      new Date(startDate),
      new Date(endDate)
    )

    return createSuccessResponse({ entries  })
  } catch (error: any) {
    logger.error('Error getting calendar entries:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/time-tracking/calendar
 * Create a new calendar time entry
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
      eventTitle,
      eventDescription,
      eventType,
      startTime,
      endTime,
      relatedOutcomeId,
      relatedTenantId,
      relatedContactId,
      relatedLeadId,
      calendarEventId,
      calendarProvider,
      notes
    } = body

    if (!eventTitle || !eventType || !startTime || !endTime) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: eventTitle, eventType, startTime, endTime')
    }

    const entry = await createCalendarEntry(user.id, {
      eventTitle,
      eventDescription,
      eventType,
      startTime,
      endTime,
      relatedOutcomeId,
      relatedTenantId,
      relatedContactId,
      relatedLeadId,
      calendarEventId,
      calendarProvider,
      notes
    })

    if (!entry) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ entry  }, 201)
  } catch (error: any) {
    logger.error('Error creating calendar entry:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

