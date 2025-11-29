import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/webhooks/sms
 * Receive SMS messages and create/update conversations
 * 
 * This endpoint should be called by Twilio SMS webhook
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.formData() // Twilio sends form data
    
    // Parse Twilio SMS webhook data
    const from = body.get('From') as string
    const to = body.get('To') as string
    const bodyText = body.get('Body') as string
    const messageSid = body.get('MessageSid') as string

    if (!from || !to || !bodyText) {
      return NextResponse.json({ error: 'Missing required SMS fields' }, { status: 400 })
    }

    // Find tenant by phone number
    const tenantId = await findTenantByPhoneNumber(to)

    if (!tenantId) {
      logger.warn(`No tenant found for phone number ${to}`)
      // Still create ticket, but without tenant association
    }

    // Check if this is a reply to existing ticket
    // Look for ticket number in message
    const ticketNumber = extractTicketNumber(bodyText)
    
    let ticketId: string | null = null

    if (ticketNumber) {
      // Find existing ticket
      const { data: existingTicket } = await adminSupabase
        .from('support_tickets')
        .select('ticket_id')
        .eq('ticket_number', ticketNumber)
        .is('deleted_at', null)
        .single()

      if (existingTicket) {
        ticketId = existingTicket.ticket_id
      }
    }

    // Create new ticket if not a reply
    if (!ticketId) {
      const newTicketNumber = `SUP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(3, '0')}`
      
      const { data: newTicket, error: ticketError } = await adminSupabase
        .from('support_tickets')
        .insert({
          tenant_id: tenantId,
          ticket_number: newTicketNumber,
          subject: `SMS from ${from}`,
          description: bodyText,
          category: 'other',
          priority: 'medium',
          status: 'open',
          channel: 'sms', // Mark as SMS channel
        })
        .select()
        .single()

      if (ticketError) {
        logger.error('Error creating ticket from SMS:', ticketError)
        return NextResponse.json({ error: ticketError.message }, { status: 500 })
      }

      ticketId = newTicket.ticket_id
    }

    // Add SMS as message in conversation
    const { data: message, error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text: bodyText,
        message_type: 'sms',
        sender_email: null,
        sender_name: from,
        is_internal: false,
        attachments: [], // SMS doesn't support attachments
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error creating SMS message:', messageError)
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    // Update ticket status to open if it was closed
    await adminSupabase
      .from('support_tickets')
      .update({
        status: 'open',
        updated_at: new Date().toISOString(),
      })
      .eq('ticket_id', ticketId)

    // TODO: Send notification to assigned team member

    return NextResponse.json({ 
      success: true, 
      ticket_id: ticketId,
      message_id: message.message_id 
    })
  } catch (error: any) {
    logger.error('Error processing SMS webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

// Helper functions
async function findTenantByPhoneNumber(phoneNumber: string): Promise<string | null> {
  const { data: tenant } = await adminSupabase
    .from('tenant_phone_numbers')
    .select('tenant_id')
    .eq('phone_number', phoneNumber)
    .is('deleted_at', null)
    .single()

  return tenant?.tenant_id || null
}

function extractTicketNumber(text: string): string | null {
  // Look for ticket number in message: "SUP-2025-001"
  const match = text.match(/(SUP-\d{4}-\d{3})/i)
  return match ? match[1].toUpperCase() : null
}

