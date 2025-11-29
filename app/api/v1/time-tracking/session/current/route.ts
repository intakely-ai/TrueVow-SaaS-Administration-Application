import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/session/current
 * Get current active session
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data: session, error } = await adminSupabase
      .from('system_time_tracking_sessions')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('login_at', { ascending: false })
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw ApiErrors.INTERNAL_ERROR()
    }

    if (!session) {
      return createSuccessResponse({ session: null  })
    }

    return createSuccessResponse({ session  })
  } catch (error: any) {
    logger.error('Error getting current session:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

