import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { sendSMSReply } from '@/lib/twilio/smsSender'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/tickets/[id]/reply/sms
 * Send SMS reply to a conversation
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

    const ticketId = params.id
    const body = await request.json()
    const { message, phone_number } = body

    if (!message || !phone_number) {
      return NextResponse.json(
        { error: 'Missing required fields: message, phone_number' },
        { status: 400 }
      )
    }

    // Get ticket info
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('ticket_number, tenant_id')
      .eq('ticket_id', ticketId)
      .is('deleted_at', null)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Send SMS
    const smsResult = await sendSMSReply(phone_number, ticket.ticket_number, message)

    if (!smsResult.success) {
      return NextResponse.json({ error: smsResult.error || 'Failed to send SMS' }, { status: 500 })
    }

    // Add message to conversation thread
    const { data: messageRecord, error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text: message,
        message_type: 'sms',
        sender_id: user.id,
        sender_email: user.email || '',
        sender_name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Support Agent',
        is_internal: false,
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error creating message:', messageError)
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    // Update ticket status
    await adminSupabase
      .from('support_tickets')
      .update({
        status: 'in_progress',
        updated_at: new Date().toISOString(),
      })
      .eq('ticket_id', ticketId)

    return NextResponse.json({
      success: true,
      message_id: messageRecord.message_id,
      message_sid: smsResult.messageSid,
    })
  } catch (error: any) {
    logger.error('Error sending SMS reply:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

