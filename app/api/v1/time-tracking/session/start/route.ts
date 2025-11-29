import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { startSession } from '@/lib/security/timeTracking/timeTracker'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/time-tracking/session/start
 * Start a new time tracking session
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
    const { ipAddress, userAgent } = body

    const session = await startSession(user.id, {
      ipAddress,
      userAgent
    })

    if (!session) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ session  }, 201)
  } catch (error: any) {
    logger.error('Error starting session:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

