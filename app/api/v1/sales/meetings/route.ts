import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/sales/meetings
 * Get all meetings
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const leadId = searchParams.get('lead_id')
    const status = searchParams.get('meeting_status')
    const meetingType = searchParams.get('meeting_type')

    let query = adminSupabase
      .from('sales_meetings')
      .select(`
        *,
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        )
      `)
      .order('scheduled_at', { ascending: false })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('meeting_status', status)
    }
    if (meetingType) {
      query = query.eq('meeting_type', meetingType)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching meetings:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ meetings: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/meetings:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/sales/meetings
 * Schedule a meeting
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      lead_id,
      meeting_type,
      scheduled_at,
      duration_minutes = 60,
      meeting_url,
      agenda,
      attendees
    } = body

    if (!lead_id || !meeting_type || !scheduled_at) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: lead_id, meeting_type, scheduled_at')
    }

    const { data, error } = await adminSupabase
      .from('sales_meetings')
      .insert({
        lead_id,
        meeting_type,
        scheduled_at,
        duration_minutes,
        meeting_url,
        agenda,
        attendees: attendees || [],
        meeting_status: 'scheduled'
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating meeting:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ meeting: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/meetings:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

