import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/tickets/[id]/reply
 * Send a reply to a conversation (handles email, SMS, chat, etc.)
 * 
 * Role-based access:
 * - Admin, Sales, Customer Success, Support: Can reply
 * - Finance, Marketing, Management: Cannot reply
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
      return NextResponse.json({ error: 'Forbidden: No permission to reply to tickets' }, { status: 403 })
    }

    const ticketId = params.id
    const body = await request.json()
    const { message, is_internal, channel } = body

    if (!message) {
      return NextResponse.json({ error: 'Missing required field: message' }, { status: 400 })
    }

    // Get ticket info
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('ticket_number, tenant_id, reporter_email, core_tenants(primary_contact_email)')
      .eq('ticket_id', ticketId)
      .is('deleted_at', null)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Add message to conversation thread
    const { data: messageRecord, error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text: message,
        message_type: is_internal ? 'note' : 'reply',
        sender_id: user.id,
        sender_email: user.email || '',
        sender_name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Support Agent',
        is_internal: is_internal || false,
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error creating message:', messageError)
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    // If not internal, send reply via appropriate channel
    if (!is_internal) {
      const recipientEmail = ticket.reporter_email || ticket.core_tenants?.primary_contact_email

      if (channel === 'email' && recipientEmail) {
        // Send email reply via SendGrid
        await fetch('/api/v1/support/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticket_id: ticketId,
            to_email: recipientEmail,
            subject: ticket.ticket_number,
            message: message,
            is_internal: false,
          }),
        })
      } else if (channel === 'sms') {
        // Send SMS via Twilio
        const { sendSMSReply } = await import('@/lib/twilio/smsSender')
        const phoneNumber = ticket.metadata?.phone_number || recipientEmail
        if (phoneNumber) {
          const smsResult = await sendSMSReply(phoneNumber, ticket.ticket_number, message)
          
          if (!smsResult.success) {
            logger.error('Failed to send SMS:', smsResult.error)
            // Don't fail the request, just log the error
          }
        }
      } else if (channel === 'chat') {
        // Send chat message via Tenant App API
        const chatSessionId = ticket.metadata?.chat_session_id
        if (chatSessionId) {
          await fetch(`/api/v1/support/tickets/${ticketId}/reply/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message,
              chat_session_id: chatSessionId,
              tenant_id: ticket.tenant_id,
            }),
          })
        }
      } else if (channel === 'facebook') {
        // Send Facebook message via Facebook Graph API
        const facebookPageId = ticket.metadata?.facebook_page_id
        const recipientId = ticket.metadata?.facebook_recipient_id
        if (facebookPageId && recipientId) {
          await fetch(`/api/v1/support/tickets/${ticketId}/reply/facebook`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message,
              facebook_page_id: facebookPageId,
              recipient_id: recipientId,
            }),
          })
        }
      }
    }

    // Update ticket status
    await adminSupabase
      .from('support_tickets')
      .update({
        status: is_internal ? undefined : 'in_progress',
        updated_at: new Date().toISOString(),
      })
      .eq('ticket_id', ticketId)

    // Update SLA tracking - mark first response if this is the first non-internal reply
    if (!is_internal) {
      const { data: slaTracking } = await adminSupabase
        .from('support_ticket_sla_tracking')
        .select('tracking_id, first_response_at')
        .eq('ticket_id', ticketId)
        .single()

      if (slaTracking && !slaTracking.first_response_at) {
        // This is the first response
        await adminSupabase
          .from('support_ticket_sla_tracking')
          .update({
            first_response_at: new Date().toISOString(),
            sla_status: 'on_track', // Reset to on_track if it was at_risk
          })
          .eq('tracking_id', slaTracking.tracking_id)
      }
    }

    return NextResponse.json({ 
      message_id: messageRecord.message_id,
      success: true 
    })
  } catch (error: any) {
    logger.error('Error sending reply:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

