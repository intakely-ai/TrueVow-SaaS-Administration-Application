import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/portal/tickets
 * Get tickets for a customer (public endpoint, email-based authentication)
 */
const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});

export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')

    if (!email) {
      return NextResponse.json({ error: 'Email parameter is required' }, { status: 400 })
    }

    // Get tickets for this email (customer-facing, no internal notes)
    const { data: tickets, error } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, ticket_number, subject, status, priority, created_at, updated_at, last_message_at')
      .eq('customer_email', email)
      .is('deleted_at', null)
      .order('updated_at', { ascending: false })

    if (error) {
      logger.error('Error fetching portal tickets:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Get message counts for each ticket
    const ticketsWithCounts = await Promise.all(
      (tickets || []).map(async (ticket) => {
        const { count } = await adminSupabase
          .from('support_ticket_messages')
          .select('*', { count: 'exact', head: true })
          .eq('ticket_id', ticket.ticket_id)
          .eq('is_internal', false) // Only count customer-visible messages

        return {
          ...ticket,
          messages_count: count || 0,
        }
      })
    )

    return NextResponse.json({ tickets: ticketsWithCounts })
  } catch (error: any) {
    logger.error('Error fetching portal tickets:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

