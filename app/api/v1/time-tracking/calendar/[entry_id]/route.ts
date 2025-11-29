import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { updateCalendarEntryStatus } from '@/lib/security/timeTracking/calendarTracking'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * PATCH /api/v1/time-tracking/calendar/[entry_id]
 * Update calendar entry status
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { entry_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const { status } = body

    if (!status) {
      throw ApiErrors.BAD_REQUEST('Missing required field: status')
    }

    const entry = await updateCalendarEntryStatus(params.entry_id, status)

    if (!entry) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ entry  })
  } catch (error: any) {
    logger.error('Error updating calendar entry:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

