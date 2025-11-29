import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/tickets/[id]/messages
 * Get all messages for a ticket (conversation thread)
 * 
 * Role-based access:
 * - All roles with VIEW_INBOX permission can view messages
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to view inbox
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view messages' }, { status: 403 })
    }

    const ticketId = params.id

    const { data: messages, error } = await adminSupabase
      .from('support_messages')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true })

    if (error) {
      logger.error('Error fetching messages:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ messages: messages || [] })
  } catch (error: any) {
    logger.error('Error fetching messages:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/tickets/[id]/messages
 * Add a message to the conversation thread
 * 
 * Role-based access:
 * - Admin, Sales, Customer Success, Support: Can add messages
 * - Finance, Marketing, Management: Cannot add messages
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to reply
    const hasReplyPermission = await hasPermission(user.id, Permissions.REPLY_TO_TICKETS)
    if (!hasReplyPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to add messages' }, { status: 403 })
    }

    const ticketId = params.id
    const body = await request.json()
    const { message_text, message_type, is_internal, attachments } = body

    if (!message_text) {
      return NextResponse.json({ error: 'Missing required field: message_text' }, { status: 400 })
    }

    const { data: message, error } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text,
        message_type: message_type || (is_internal ? 'note' : 'reply'),
        sender_id: user.id,
        sender_email: user.email || '',
        sender_name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Support Agent',
        is_internal: is_internal || false,
        attachments: attachments || [],
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating message:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Update ticket updated_at
    await adminSupabase
      .from('support_tickets')
      .update({ updated_at: new Date().toISOString() })
      .eq('ticket_id', ticketId)

    // Update SLA tracking if this is the first response (non-internal)
    if (!is_internal) {
      const { data: tracking } = await adminSupabase
        .from('support_ticket_sla_tracking')
        .select('*')
        .eq('ticket_id', ticketId)
        .single()

      if (tracking && !tracking.first_response_at) {
        // This is the first response
        const now = new Date()
        const dueAt = new Date(tracking.first_response_due_at)
        await adminSupabase
          .from('support_ticket_sla_tracking')
          .update({
            first_response_at: now.toISOString(),
            sla_status: now <= dueAt ? 'on_track' : 'breached',
          })
          .eq('tracking_id', tracking.tracking_id)
      }
    }

    // Send email notification if not internal and customer email exists
    if (!is_internal) {
      const { data: ticket } = await adminSupabase
        .from('support_tickets')
        .select('customer_email, ticket_number, subject')
        .eq('ticket_id', ticketId)
        .single()

      if (ticket?.customer_email && process.env.SENDGRID_API_KEY) {
        try {
          const { SendGridClient } = await import('@/lib/integrations/email/sendgrid')
          const sendGrid = new SendGridClient({
            apiKey: process.env.SENDGRID_API_KEY,
            fromEmail: process.env.SENDGRID_FROM_EMAIL || 'support@truevow.law',
            fromName: process.env.SENDGRID_FROM_NAME || 'TrueVow Support',
          })

          const ticketUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/customer-portal/tickets/${ticketId}`
          await sendGrid.sendTicketReplyNotification(
            ticket.customer_email,
            ticket.ticket_number,
            message.trim(),
            ticketUrl,
            `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email || 'Support Agent'
          )
        } catch (emailError) {
          logger.error('Error sending email notification:', emailError)
          // Don't fail the request if email fails
        }
      }
    }

    return NextResponse.json({ message }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating message:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

