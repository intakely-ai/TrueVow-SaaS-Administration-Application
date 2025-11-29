import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/support/sla
 * Get SLA status for tickets
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const ticketId = searchParams.get('ticket_id')

    if (ticketId) {
      // Get SLA for specific ticket
      const { data: ticket, error } = await adminSupabase
        .from('support_tickets')
        .select('ticket_id, created_at, priority, status, response_time_minutes, resolution_time_minutes')
        .eq('ticket_id', ticketId)
        .is('deleted_at', null)
        .single()

      if (error || !ticket) {
        throw ApiErrors.NOT_FOUND('Ticket not found')
      }

      // Calculate SLA targets based on priority
      const slaTargets = {
        urgent: { response: 15, resolution: 240 }, // 15 min response, 4 hour resolution
        high: { response: 60, resolution: 1440 }, // 1 hour response, 24 hour resolution
        medium: { response: 240, resolution: 2880 }, // 4 hour response, 48 hour resolution
        low: { response: 1440, resolution: 7200 }, // 24 hour response, 5 day resolution
      }

      const target = slaTargets[ticket.priority as keyof typeof slaTargets] || slaTargets.medium
      const now = new Date()
      const createdAt = new Date(ticket.created_at)
      const minutesSinceCreation = Math.floor((now.getTime() - createdAt.getTime()) / 60000)

      // Check if first response time is met
      const firstResponse = await adminSupabase
        .from('support_messages')
        .select('created_at')
        .eq('ticket_id', ticketId)
        .eq('is_internal', false)
        .neq('sender_email', ticket.reporter_email || '')
        .order('created_at', { ascending: true })
        .limit(1)
        .single()

      const responseTime = firstResponse.data
        ? Math.floor((new Date(firstResponse.data.created_at).getTime() - createdAt.getTime()) / 60000)
        : minutesSinceCreation

      const slaStatus = {
        ticket_id: ticket.ticket_id,
        priority: ticket.priority,
        response_target_minutes: target.response,
        resolution_target_minutes: target.resolution,
        response_time_minutes: responseTime,
        response_status: responseTime <= target.response ? 'on_time' : responseTime <= target.response * 1.5 ? 'at_risk' : 'breached',
        resolution_time_minutes: ticket.resolution_time_minutes || null,
        resolution_status: ticket.status === 'resolved' || ticket.status === 'closed'
          ? (ticket.resolution_time_minutes && ticket.resolution_time_minutes <= target.resolution ? 'on_time' : 'breached')
          : 'pending',
        minutes_since_creation: minutesSinceCreation,
      }

      return createSuccessResponse({ sla: slaStatus  })
    } else {
      // Get all tickets with SLA status
      const { data: tickets, error } = await adminSupabase
        .from('support_tickets')
        .select('ticket_id, created_at, priority, status')
        .in('status', ['open', 'in_progress'])
        .is('deleted_at', null)

      if (error) {
        throw ApiErrors.DATABASE_ERROR('Database error', error)
      }

      // Calculate SLA for each ticket
      const slaStatuses = await Promise.all(
        (tickets || []).map(async (ticket) => {
          const slaTargets = {
            urgent: { response: 15, resolution: 240 },
            high: { response: 60, resolution: 1440 },
            medium: { response: 240, resolution: 2880 },
            low: { response: 1440, resolution: 7200 },
          }

          const target = slaTargets[ticket.priority as keyof typeof slaTargets] || slaTargets.medium
          const now = new Date()
          const createdAt = new Date(ticket.created_at)
          const minutesSinceCreation = Math.floor((now.getTime() - createdAt.getTime()) / 60000)

          const firstResponse = await adminSupabase
            .from('support_messages')
            .select('created_at')
            .eq('ticket_id', ticket.ticket_id)
            .eq('is_internal', false)
            .order('created_at', { ascending: true })
            .limit(1)
            .single()

          const responseTime = firstResponse.data
            ? Math.floor((new Date(firstResponse.data.created_at).getTime() - createdAt.getTime()) / 60000)
            : minutesSinceCreation

          return {
            ticket_id: ticket.ticket_id,
            priority: ticket.priority,
            response_status: responseTime <= target.response ? 'on_time' : responseTime <= target.response * 1.5 ? 'at_risk' : 'breached',
            minutes_since_creation: minutesSinceCreation,
          }
        })
      )

      return createSuccessResponse({ sla_statuses: slaStatuses  })
    }
  } catch (error: any) {
    logger.error('Error fetching SLA status:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/support/sla/check
 * Check SLA and send alerts for at-risk/breached tickets
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    // Get all open/in-progress tickets
    const { data: tickets, error } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, created_at, priority, status, assigned_to')
      .in('status', ['open', 'in_progress'])
      .is('deleted_at', null)

    if (error) {
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    const alerts: any[] = []

    for (const ticket of tickets || []) {
      const slaTargets = {
        urgent: { response: 15, resolution: 240 },
        high: { response: 60, resolution: 1440 },
        medium: { response: 240, resolution: 2880 },
        low: { response: 1440, resolution: 7200 },
      }

      const target = slaTargets[ticket.priority as keyof typeof slaTargets] || slaTargets.medium
      const now = new Date()
      const createdAt = new Date(ticket.created_at)
      const minutesSinceCreation = Math.floor((now.getTime() - createdAt.getTime()) / 60000)

      // Check response time
      if (minutesSinceCreation > target.response) {
        const status = minutesSinceCreation > target.response * 1.5 ? 'breached' : 'at_risk'

        // Create alert notification
        if (ticket.assigned_to) {
          await adminSupabase
            .from('support_notifications')
            .insert({
              user_id: ticket.assigned_to,
              ticket_id: ticket.ticket_id,
              type: 'sla_alert',
              message: `SLA ${status}: Ticket ${ticket.ticket_id} response time is ${status === 'breached' ? 'breached' : 'at risk'}`,
              is_read: false,
            })
        }

        alerts.push({
          ticket_id: ticket.ticket_id,
          status,
          minutes_since_creation: minutesSinceCreation,
          target_minutes: target.response,
        })
      }
    }

    return createSuccessResponse({ success: true,
      alerts_sent: alerts.length,
      alerts,
     })
  } catch (error: any) {
    logger.error('Error checking SLA:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

