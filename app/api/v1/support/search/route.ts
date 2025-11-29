import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions, getUserRole, getCategoryFilterForRole } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/support/search
 * Search conversations by keyword, tenant, status, etc.
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check if user has permission to view inbox
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to view inbox')
    }

    // Get user role for filtering
    const userRole = await getUserRole(user.id)
    if (!userRole) {
      return ApiErrors.FORBIDDEN('Forbidden: Invalid user role')
    }

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    const tenantId = searchParams.get('tenant_id')
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const channel = searchParams.get('channel')
    const assignedTo = searchParams.get('assigned_to')
    const category = searchParams.get('category')
    const dateFrom = searchParams.get('date_from')
    const dateTo = searchParams.get('date_to')
    const limit = parseInt(searchParams.get('limit') || '50')

    if (!query && !tenantId && !status && !priority && !channel && !assignedTo && !category && !dateFrom && !dateTo) {
      throw ApiErrors.BAD_REQUEST('At least one search parameter required')
    }

    let ticketsQuery = adminSupabase
      .from('support_tickets')
      .select(`
        *,
        core_tenants (
          firm_name,
          slug
        ),
        assigned_to_user:core_users!assigned_to (
          user_id,
          first_name,
          last_name,
          email
        )
      `)
      .is('deleted_at', null)
      .order('updated_at', { ascending: false })
      .limit(limit)

    // Apply role-based category filtering
    const categoryFilter = getCategoryFilterForRole(userRole)
    if (categoryFilter) {
      ticketsQuery = ticketsQuery.in('category', categoryFilter)
    }

    // Text search in subject and description
    if (query) {
      ticketsQuery = ticketsQuery.or(`subject.ilike.%${query}%,description.ilike.%${query}%`)
    }

    // Filter by tenant
    if (tenantId) {
      ticketsQuery = ticketsQuery.eq('tenant_id', tenantId)
    }

    // Filter by status
    if (status) {
      ticketsQuery = ticketsQuery.eq('status', status)
    }

    // Filter by priority
    if (priority) {
      ticketsQuery = ticketsQuery.eq('priority', priority)
    }

    // Filter by channel
    if (channel) {
      ticketsQuery = ticketsQuery.eq('channel', channel)
    }

    // Filter by assigned to
    if (assignedTo) {
      ticketsQuery = ticketsQuery.eq('assigned_to', assignedTo)
    }

    // Filter by category
    if (category) {
      ticketsQuery = ticketsQuery.eq('category', category)
    }

    // Filter by date range
    if (dateFrom) {
      ticketsQuery = ticketsQuery.gte('created_at', dateFrom)
    }
    if (dateTo) {
      // Add one day to include the entire end date
      const endDate = new Date(dateTo)
      endDate.setDate(endDate.getDate() + 1)
      ticketsQuery = ticketsQuery.lt('created_at', endDate.toISOString())
    }

    const { data: tickets, error } = await ticketsQuery

    if (error) {
      logger.error('Error searching tickets:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // If query provided, also search in messages
    let messageMatches: any[] = []
    if (query) {
      const { data: messages, error: messageError } = await adminSupabase
        .from('support_messages')
        .select('ticket_id, message_text')
        .ilike('message_text', `%${query}%`)
        .limit(100)

      if (!messageError && messages) {
        const ticketIds = [...new Set(messages.map((m) => m.ticket_id))]
        
        // Get tickets for matching messages
        const { data: messageTickets } = await adminSupabase
          .from('support_tickets')
          .select(`
            *,
            core_tenants (
              firm_name,
              slug
            )
          `)
          .in('ticket_id', ticketIds)
          .is('deleted_at', null)

        messageMatches = messageTickets || []
      }
    }

    // Combine and deduplicate results
    const allTickets = [...(tickets || []), ...messageMatches]
    const uniqueTickets = Array.from(
      new Map(allTickets.map((t) => [t.ticket_id, t])).values()
    )

    return createSuccessResponse({ tickets: uniqueTickets,
      count: uniqueTickets.length,
      query,
     })
  } catch (error: any) {
    logger.error('Error searching conversations:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

