import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/analytics/track
 * 
 * Track custom analytics events server-side
 * Useful for:
 * - Scroll depth tracking
 * - Form submissions
 * - Button clicks
 * - Conversion events
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const body = await request.json()
    const {
      event_type,
      event_name,
      page_path,
      user_id,
      session_id,
      metadata,
      timestamp,
    } = body

    if (!event_type || !event_name) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: event_type, event_name')
    }

    // Store in database for custom analytics
    const { error } = await adminSupabase.from('analytics_events').insert({
      event_type,
      event_name,
      page_path: page_path || null,
      user_id: user_id || null,
      session_id: session_id || null,
      metadata: metadata || {},
      created_at: timestamp || new Date().toISOString(),
    })

    if (error) {
      logger.error('Error tracking analytics event:', error)
      // Don't fail the request if analytics tracking fails
      return createSuccessResponse({ success: true, warning: 'Analytics tracking failed'  })
    }

    return createSuccessResponse({ success: true  })
  } catch (error: any) {
    logger.error('Error in analytics tracking:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

