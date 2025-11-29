import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/support/agent-performance
 * Get agent performance metrics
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
      return ApiErrors.FORBIDDEN('Forbidden: No permission to view agent performance')
    }

    const { searchParams } = new URL(request.url)
    const agentId = searchParams.get('agent_id')
    const periodType = searchParams.get('period_type') || 'monthly'
    const periodStart = searchParams.get('period_start')
    const periodEnd = searchParams.get('period_end')

    // If no dates provided, use current period
    const endDate = periodEnd || new Date().toISOString().split('T')[0]
    const startDate = periodStart || (() => {
      const date = new Date()
      if (periodType === 'daily') {
        date.setDate(date.getDate() - 1)
      } else if (periodType === 'weekly') {
        date.setDate(date.getDate() - 7)
      } else {
        date.setMonth(date.getMonth() - 1)
      }
      return date.toISOString().split('T')[0]
    })()

    let query = adminSupabase
      .from('support_agent_performance_metrics')
      .select(`
        *,
        core_users (
          user_id,
          full_name,
          email,
          role
        )
      `)
      .eq('period_type', periodType)
      .gte('period_end', startDate)
      .lte('period_end', endDate)
      .order('tickets_resolved', { ascending: false })

    if (agentId) {
      query = query.eq('user_id', agentId)
    }

    const { data: metrics, error } = await query

    if (error) {
      logger.error('Error fetching agent performance:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Format metrics
    const formattedMetrics = (metrics || []).map((metric: any) => ({
      metricId: metric.metric_id,
      userId: metric.user_id,
      userName: metric.core_users?.full_name || metric.core_users?.email,
      userEmail: metric.core_users?.email,
      userRole: metric.core_users?.role,
      periodStart: metric.period_start,
      periodEnd: metric.period_end,
      periodType: metric.period_type,
      ticketsAssigned: metric.tickets_assigned,
      ticketsResolved: metric.tickets_resolved,
      ticketsClosed: metric.tickets_closed,
      ticketsEscalated: metric.tickets_escalated,
      avgFirstResponseTime: metric.avg_first_response_time,
      avgResolutionTime: metric.avg_resolution_time,
      fastestResponseTime: metric.fastest_response_time,
      slowestResponseTime: metric.slowest_response_time,
      csatScore: metric.csat_score,
      csatCount: metric.csat_count,
      npsScore: metric.nps_score,
      slaMetCount: metric.sla_met_count,
      slaBreachedCount: metric.sla_breached_count,
      slaMetPercentage: metric.sla_met_percentage,
      messagesSent: metric.messages_sent,
      internalNotesAdded: metric.internal_notes_added,
      ticketsReopened: metric.tickets_reopened,
      totalTimeLogged: metric.total_time_logged,
      avgTimePerTicket: metric.avg_time_per_ticket,
      calculatedAt: metric.calculated_at,
    }))

    return createSuccessResponse({ metrics: formattedMetrics  })
  } catch (error: any) {
    logger.error('Error in agent performance:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/support/agent-performance/calculate
 * Trigger calculation of agent performance metrics
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to calculate metrics')
    }

    const body = await request.json()
    const { agent_id, period_start, period_end, period_type } = body

    if (!agent_id || !period_start || !period_end || !period_type) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: agent_id, period_start, period_end, period_type')
    }

    // Call the database function to calculate metrics
    const { data, error } = await adminSupabase.rpc('calculate_agent_performance', {
      p_user_id: agent_id,
      p_period_start: period_start,
      p_period_end: period_end,
      p_period_type: period_type,
    })

    if (error) {
      logger.error('Error calculating agent performance:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ success: true, metric_id: data  })
  } catch (error: any) {
    logger.error('Error in calculate agent performance:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

