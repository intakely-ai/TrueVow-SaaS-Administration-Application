import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/portal/tickets/[id]/messages
 * Get messages for a ticket (public endpoint, customer-visible only)
 */
const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});

export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ticketNumber = params.id
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')

    // Get ticket to verify email
    const { data: ticket } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, customer_email')
      .eq('ticket_number', ticketNumber)
      .single()

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Verify email matches (if provided)
    if (email && ticket.customer_email !== email) {
      return NextResponse.json({ error: 'Unauthorized: Email does not match ticket' }, { status: 403 })
    }

    // Get messages (only customer-visible, no internal notes)
    const { data: messages, error } = await adminSupabase
      .from('support_ticket_messages')
      .select('message_id, message_text, sender_email, sender_name, created_at, is_internal')
      .eq('ticket_id', ticket.ticket_id)
      .eq('is_internal', false) // Only customer-visible messages
      .order('created_at', { ascending: true })

    if (error) {
      logger.error('Error fetching portal messages:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ messages: messages || [] })
  } catch (error: any) {
    logger.error('Error fetching portal messages:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

