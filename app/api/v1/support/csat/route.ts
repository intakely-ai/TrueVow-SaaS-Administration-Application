import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/support/csat
 * Submit a CSAT/NPS survey
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const body = await request.json()
    const { ticket_id, survey_type, rating, comment, feedback_categories, customer_email, customer_name, tenant_id, agent_id, ticket_number, survey_channel } = body

    if (!ticket_id || !survey_type || rating === undefined) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: ticket_id, survey_type, rating')
    }

    // Validate rating based on survey type
    if (survey_type === 'csat' && (rating < 1 || rating > 5)) {
      throw ApiErrors.BAD_REQUEST('CSAT rating must be between 1 and 5')
    }
    if (survey_type === 'nps' && (rating < 0 || rating > 10)) {
      throw ApiErrors.BAD_REQUEST('NPS rating must be between 0 and 10')
    }
    if (survey_type === 'ces' && (rating < 1 || rating > 7)) {
      throw ApiErrors.BAD_REQUEST('CES rating must be between 1 and 7')
    }

    // Get ticket info if not provided
    let ticketNumber = ticket_number
    let agentId = agent_id
    let tenantId = tenant_id

    if (!ticketNumber || !agentId) {
      const { data: ticket } = await adminSupabase
        .from('support_tickets')
        .select('ticket_number, assigned_to, tenant_id')
        .eq('ticket_id', ticket_id)
        .single()

      if (ticket) {
        ticketNumber = ticketNumber || ticket.ticket_number
        agentId = agentId || ticket.assigned_to
        tenantId = tenantId || ticket.tenant_id
      }
    }

    const { data: survey, error } = await adminSupabase
      .from('support_csat_surveys')
      .insert({
        ticket_id,
        survey_type,
        rating,
        comment: comment || null,
        feedback_categories: feedback_categories || null,
        customer_email: customer_email || null,
        customer_name: customer_name || null,
        tenant_id: tenantId || null,
        agent_id: agentId || null,
        ticket_number: ticketNumber || null,
        survey_completed_at: new Date().toISOString(),
        survey_channel: survey_channel || 'web',
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating survey:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ survey  }, 201)
  } catch (error: any) {
    logger.error('Error creating survey:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * GET /api/v1/support/csat
 * Get CSAT/NPS survey results
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_REPORTS)
    if (!hasViewPermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to view surveys')
    }

    const { searchParams } = new URL(request.url)
    const surveyType = searchParams.get('survey_type')
    const tenantId = searchParams.get('tenant_id')
    const agentId = searchParams.get('agent_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    let query = adminSupabase
      .from('support_csat_surveys')
      .select('*')
      .not('survey_completed_at', 'is', null)
      .order('survey_completed_at', { ascending: false })
      .limit(1000)

    if (surveyType) {
      query = query.eq('survey_type', surveyType)
    }

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (agentId) {
      query = query.eq('agent_id', agentId)
    }

    if (startDate) {
      query = query.gte('survey_completed_at', startDate)
    }

    if (endDate) {
      query = query.lte('survey_completed_at', endDate)
    }

    const { data: surveys, error } = await query

    if (error) {
      logger.error('Error fetching surveys:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Calculate aggregate metrics
    const metrics = {
      total_surveys: surveys?.length || 0,
      csat: {
        count: surveys?.filter(s => s.survey_type === 'csat').length || 0,
        average: surveys?.filter(s => s.survey_type === 'csat').reduce((sum, s) => sum + s.rating, 0) / (surveys?.filter(s => s.survey_type === 'csat').length || 1) || 0,
        distribution: {
          1: surveys?.filter(s => s.survey_type === 'csat' && s.rating === 1).length || 0,
          2: surveys?.filter(s => s.survey_type === 'csat' && s.rating === 2).length || 0,
          3: surveys?.filter(s => s.survey_type === 'csat' && s.rating === 3).length || 0,
          4: surveys?.filter(s => s.survey_type === 'csat' && s.rating === 4).length || 0,
          5: surveys?.filter(s => s.survey_type === 'csat' && s.rating === 5).length || 0,
        },
      },
      nps: {
        count: surveys?.filter(s => s.survey_type === 'nps').length || 0,
        promoters: surveys?.filter(s => s.survey_type === 'nps' && s.rating >= 9).length || 0,
        passives: surveys?.filter(s => s.survey_type === 'nps' && s.rating >= 7 && s.rating <= 8).length || 0,
        detractors: surveys?.filter(s => s.survey_type === 'nps' && s.rating <= 6).length || 0,
        score: 0, // Will calculate below
      },
      ces: {
        count: surveys?.filter(s => s.survey_type === 'ces').length || 0,
        average: surveys?.filter(s => s.survey_type === 'ces').reduce((sum, s) => sum + s.rating, 0) / (surveys?.filter(s => s.survey_type === 'ces').length || 1) || 0,
      },
    }

    // Calculate NPS score
    if (metrics.nps.count > 0) {
      const promoterPercent = (metrics.nps.promoters / metrics.nps.count) * 100
      const detractorPercent = (metrics.nps.detractors / metrics.nps.count) * 100
      metrics.nps.score = Math.round(promoterPercent - detractorPercent)
    }

    return createSuccessResponse({ surveys: surveys || [],
      metrics,
     })
  } catch (error: any) {
    logger.error('Error fetching surveys:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)


