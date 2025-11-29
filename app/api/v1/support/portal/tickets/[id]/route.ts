import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/portal/tickets/[id]
 * Get a single ticket by ticket number (public endpoint)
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

    // Find ticket by ticket_number
    const { data: ticket, error } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, ticket_number, subject, status, priority, created_at, updated_at, last_message_at, customer_email')
      .eq('ticket_number', ticketNumber)
      .is('deleted_at', null)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
      }
      logger.error('Error fetching portal ticket:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Verify email matches (if provided)
    if (email && ticket.customer_email !== email) {
      return NextResponse.json({ error: 'Unauthorized: Email does not match ticket' }, { status: 403 })
    }

    return NextResponse.json({ ticket })
  } catch (error: any) {
    logger.error('Error fetching portal ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

