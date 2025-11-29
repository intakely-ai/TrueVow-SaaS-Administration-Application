import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { sendEmail } from '@/lib/email/sender'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/portal/tickets/[id]/reply
 * Add a reply to a ticket from customer portal (public endpoint)
 */
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ticketNumber = params.id
    const body = await request.json()
    const { message, email } = body

    if (!message || !email) {
      return NextResponse.json({ error: 'Missing required fields: message, email' }, { status: 400 })
    }

    // Get ticket to verify email
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, customer_email, status, assigned_to')
      .eq('ticket_number', ticketNumber)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Verify email matches
    if (ticket.customer_email !== email) {
      return NextResponse.json({ error: 'Unauthorized: Email does not match ticket' }, { status: 403 })
    }

    // Add message
    const { data: newMessage, error: messageError } = await adminSupabase
      .from('support_ticket_messages')
      .insert({
        ticket_id: ticket.ticket_id,
        message_text: message,
        sender_email: email,
        sender_name: email.split('@')[0], // Use email prefix as name
        is_internal: false,
        message_type: 'reply',
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error creating message:', messageError)
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    // Update ticket status to 'open' if it was closed/resolved
    if (ticket.status === 'closed' || ticket.status === 'resolved') {
      await adminSupabase
        .from('support_tickets')
        .update({
          status: 'open',
          updated_at: new Date().toISOString(),
          last_message_at: new Date().toISOString(),
        })
        .eq('ticket_id', ticket.ticket_id)
    } else {
      // Just update last_message_at
      await adminSupabase
        .from('support_tickets')
        .update({
          updated_at: new Date().toISOString(),
          last_message_at: new Date().toISOString(),
        })
        .eq('ticket_id', ticket.ticket_id)
    }

    // Notify assigned agent (if assigned)
    if (ticket.assigned_to) {
      try {
        const { data: agent } = await adminSupabase
          .from('system_admin_users')
          .select('email, first_name')
          .eq('admin_id', ticket.assigned_to)
          .single()

        if (agent) {
          await sendEmail({
            to: agent.email,
            subject: `New reply on ticket ${ticketNumber}`,
            html: `
              <p>You have received a new reply on ticket <strong>${ticketNumber}</strong>:</p>
              <p>${message}</p>
              <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/customer-support/inbox/${ticket.ticket_id}">View Ticket</a></p>
            `,
            from: process.env.SUPPORT_EMAIL || 'support@truevow.com',
          })
        }
      } catch (emailError) {
        logger.error('Error sending notification email:', emailError)
        // Don't fail the request if email fails
      }
    }

    return NextResponse.json({ message: newMessage }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating portal reply:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

