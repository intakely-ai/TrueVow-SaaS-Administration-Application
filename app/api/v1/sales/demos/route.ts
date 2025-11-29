import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/sales/demos
 * Get all demos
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
    const status = searchParams.get('demo_status')
    const presenterId = searchParams.get('presenter_id')

    let query = adminSupabase
      .from('sales_demos')
      .select(`
        *,
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        ),
        sales_scripts:demo_script_id (
          script_id,
          script_name
        )
      `)
      .order('scheduled_at', { ascending: false })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('demo_status', status)
    }
    if (presenterId) {
      query = query.eq('presenter_id', presenterId)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching demos:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ demos: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/demos:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/sales/demos
 * Schedule a demo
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
      demo_type,
      scheduled_at,
      duration_minutes = 30,
      demo_url,
      demo_script_id,
      presenter_id
    } = body

    if (!lead_id || !demo_type || !scheduled_at) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: lead_id, demo_type, scheduled_at')
    }

    const { data, error } = await adminSupabase
      .from('sales_demos')
      .insert({
        lead_id,
        demo_type,
        scheduled_at,
        duration_minutes,
        demo_url,
        demo_script_id,
        presenter_id: presenter_id || user.id,
        demo_status: 'scheduled'
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating demo:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ demo: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/demos:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

