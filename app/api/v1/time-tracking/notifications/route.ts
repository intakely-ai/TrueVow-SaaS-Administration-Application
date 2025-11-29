import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getUnreadNotifications, markNotificationAsRead } from '@/lib/security/timeTracking/outcomeNotifications'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/notifications
 * Get unread notifications for the current user
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const notifications = await getUnreadNotifications(user.id)

    return createSuccessResponse({ notifications  })
  } catch (error: any) {
    logger.error('Error getting notifications:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

