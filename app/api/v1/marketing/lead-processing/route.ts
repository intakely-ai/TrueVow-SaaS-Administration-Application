import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/marketing/lead-processing
 * Process a lead through automated workflow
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
      workflow_type,
      workflow_steps
    } = body

    if (!lead_id || !workflow_type) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: lead_id, workflow_type')
    }

    // Verify lead exists
    const { data: lead, error: leadError } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', lead_id)
      .single()

    if (leadError || !lead) {
      throw ApiErrors.NOT_FOUND('Lead not found')
    }

    // Create processing record
    const { data, error } = await adminSupabase
      .from('marketing_lead_processing')
      .insert({
        lead_id,
        workflow_type,
        workflow_steps: workflow_steps || [],
        processing_status: 'processing',
        current_step: 0
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating lead processing:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // TODO: Execute automated workflow steps
    // This would trigger qualification, routing, notifications, etc.

    return createSuccessResponse({ processing: data,
      message: 'Lead processing started'
     }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/marketing/lead-processing:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * GET /api/v1/marketing/lead-processing
 * Get lead processing records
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
    const status = searchParams.get('processing_status')

    let query = adminSupabase
      .from('marketing_lead_processing')
      .select(`
        *,
        sales_leads:lead_id (
          lead_id,
          firm_name,
          contact_name
        )
      `)
      .order('created_at', { ascending: false })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('processing_status', status)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching lead processing:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ processing: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/marketing/lead-processing:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

