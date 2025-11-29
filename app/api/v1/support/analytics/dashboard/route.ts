import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/analytics/dashboard
 * Get comprehensive analytics dashboard data
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_REPORTS)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view analytics' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const tenantId = searchParams.get('tenant_id')
    const agentId = searchParams.get('agent_id')

    // Build date filter
    const dateFilter: any = {}
    if (startDate) dateFilter.gte = startDate
    if (endDate) dateFilter.lte = endDate

    // Get ticket volume
    let ticketQuery = adminSupabase
      .from('support_tickets')
      .select('ticket_id, status, priority, created_at, resolved_at, assigned_to, channel, category')
      .is('deleted_at', null)

    if (startDate) {
      ticketQuery = ticketQuery.gte('created_at', startDate)
    }
    if (endDate) {
      ticketQuery = ticketQuery.lte('created_at', endDate)
    }
    if (tenantId) {
      ticketQuery = ticketQuery.eq('tenant_id', tenantId)
    }
    if (agentId) {
      ticketQuery = ticketQuery.eq('assigned_to', agentId)
    }

    const { data: tickets, error: ticketsError } = await ticketQuery

    if (ticketsError) {
      logger.error('Error fetching tickets:', ticketsError)
      return NextResponse.json({ error: ticketsError.message }, { status: 500 })
    }

    // Calculate metrics
    const totalTickets = tickets?.length || 0
    const openTickets = tickets?.filter(t => ['open', 'in_progress'].includes(t.status)).length || 0
    const resolvedTickets = tickets?.filter(t => t.status === 'resolved').length || 0
    const closedTickets = tickets?.filter(t => t.status === 'closed').length || 0

    // Calculate average response time (first response)
    const ticketsWithFirstResponse = tickets?.filter(t => t.resolved_at) || []
    let avgResponseTime = 0
    if (ticketsWithFirstResponse.length > 0) {
      // This is simplified - in production, you'd track first_response_at
      const totalTime = ticketsWithFirstResponse.reduce((sum, t) => {
        const created = new Date(t.created_at).getTime()
        const resolved = new Date(t.resolved_at).getTime()
        return sum + (resolved - created)
      }, 0)
      avgResponseTime = Math.round(totalTime / ticketsWithFirstResponse.length / 1000 / 60) // minutes
    }

    // Calculate resolution rate
    const resolutionRate = totalTickets > 0 ? ((resolvedTickets + closedTickets) / totalTickets) * 100 : 0

    // Get CSAT data
    let csatQuery = adminSupabase
      .from('support_csat_surveys')
      .select('rating, survey_type, survey_completed_at')
      .not('survey_completed_at', 'is', null)

    if (startDate) {
      csatQuery = csatQuery.gte('survey_completed_at', startDate)
    }
    if (endDate) {
      csatQuery = csatQuery.lte('survey_completed_at', endDate)
    }

    const { data: surveys, error: surveysError } = await csatQuery

    // Calculate CSAT
    const csatSurveys = surveys?.filter(s => s.survey_type === 'csat') || []
    const avgCSAT = csatSurveys.length > 0
      ? csatSurveys.reduce((sum, s) => sum + s.rating, 0) / csatSurveys.length
      : 0

    // Calculate NPS
    const npsSurveys = surveys?.filter(s => s.survey_type === 'nps') || []
    const promoters = npsSurveys.filter(s => s.rating >= 9).length
    const detractors = npsSurveys.filter(s => s.rating <= 6).length
    const npsScore = npsSurveys.length > 0
      ? Math.round(((promoters - detractors) / npsSurveys.length) * 100)
      : 0

    // Get agent performance
    const agentPerformance: Record<string, any> = {}
    if (tickets) {
      tickets.forEach((ticket: any) => {
        if (ticket.assigned_to) {
          if (!agentPerformance[ticket.assigned_to]) {
            agentPerformance[ticket.assigned_to] = {
              agent_id: ticket.assigned_to,
              total_tickets: 0,
              resolved_tickets: 0,
              open_tickets: 0,
            }
          }
          agentPerformance[ticket.assigned_to].total_tickets++
          if (ticket.status === 'resolved' || ticket.status === 'closed') {
            agentPerformance[ticket.assigned_to].resolved_tickets++
          } else {
            agentPerformance[ticket.assigned_to].open_tickets++
          }
        }
      })
    }

    // Get channel distribution
    const channelDistribution: Record<string, number> = {}
    tickets?.forEach((ticket: any) => {
      const channel = ticket.channel || 'unknown'
      channelDistribution[channel] = (channelDistribution[channel] || 0) + 1
    })

    // Get category distribution
    const categoryDistribution: Record<string, number> = {}
    tickets?.forEach((ticket: any) => {
      const category = ticket.category || 'uncategorized'
      categoryDistribution[category] = (categoryDistribution[category] || 0) + 1
    })

    // Get priority distribution
    const priorityDistribution: Record<string, number> = {}
    tickets?.forEach((ticket: any) => {
      const priority = ticket.priority || 'medium'
      priorityDistribution[priority] = (priorityDistribution[priority] || 0) + 1
    })

    return NextResponse.json({
      overview: {
        total_tickets: totalTickets,
        open_tickets: openTickets,
        resolved_tickets: resolvedTickets,
        closed_tickets: closedTickets,
        resolution_rate: Math.round(resolutionRate * 100) / 100,
        avg_response_time_minutes: avgResponseTime,
      },
      satisfaction: {
        csat_score: Math.round(avgCSAT * 100) / 100,
        csat_count: csatSurveys.length,
        nps_score: npsScore,
        nps_count: npsSurveys.length,
      },
      agent_performance: Object.values(agentPerformance),
      channel_distribution: channelDistribution,
      category_distribution: categoryDistribution,
      priority_distribution: priorityDistribution,
    })
  } catch (error: any) {
    logger.error('Error fetching analytics:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

