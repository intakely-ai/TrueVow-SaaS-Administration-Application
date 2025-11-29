import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/sales/followups
 * Get all follow-ups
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
    const status = searchParams.get('followup_status')
    const assignedTo = searchParams.get('assigned_to')

    let query = adminSupabase
      .from('sales_followups')
      .select(`
        *,
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        )
      `)
      .order('scheduled_at', { ascending: true })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('followup_status', status)
    }
    if (assignedTo) {
      query = query.eq('assigned_to', assignedTo)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching follow-ups:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ followups: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/followups:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/sales/followups
 * Schedule a follow-up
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
      followup_type,
      scheduled_at,
      followup_content,
      assigned_to
    } = body

    if (!lead_id || !followup_type || !scheduled_at) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: lead_id, followup_type, scheduled_at')
    }

    const { data, error } = await adminSupabase
      .from('sales_followups')
      .insert({
        lead_id,
        followup_type,
        scheduled_at,
        followup_content,
        assigned_to: assigned_to || user.id,
        followup_status: 'scheduled'
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating follow-up:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ followup: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/followups:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

