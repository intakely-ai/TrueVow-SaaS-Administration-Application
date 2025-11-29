import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/webhooks/chat
 * Receive web chat messages and create/update conversations
 * 
 * This endpoint should be called by Tenant App when a chat message is received
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    const {
      tenant_id,
      session_id,
      from_name,
      from_email,
      message_text,
      is_new_conversation,
    } = body

    if (!tenant_id || !message_text) {
      return NextResponse.json({ error: 'Missing required fields: tenant_id, message_text' }, { status: 400 })
    }

    let ticketId: string | null = null

    // If not a new conversation, find existing ticket by session_id
    if (!is_new_conversation && session_id) {
      const { data: existingTicket } = await adminSupabase
        .from('support_tickets')
        .select('ticket_id')
        .eq('tenant_id', tenant_id)
        .eq('session_id', session_id) // TODO: Add session_id column if needed
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (existingTicket) {
        ticketId = existingTicket.ticket_id
      }
    }

    // Create new ticket if new conversation
    if (!ticketId) {
      const ticketNumber = `SUP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(3, '0')}`
      
      const { data: newTicket, error: ticketError } = await adminSupabase
        .from('support_tickets')
        .insert({
          tenant_id: tenant_id,
          ticket_number: ticketNumber,
          subject: `Web Chat from ${from_name || 'Customer'}`,
          description: message_text,
          category: 'technical',
          priority: 'medium',
          status: 'open',
          channel: 'chat', // Mark as chat channel
          session_id: session_id, // TODO: Add session_id column if needed
        })
        .select()
        .single()

      if (ticketError) {
        logger.error('Error creating ticket from chat:', ticketError)
        return NextResponse.json({ error: ticketError.message }, { status: 500 })
      }

      ticketId = newTicket.ticket_id
    }

    // Add chat message to conversation
    const { data: message, error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text: message_text,
        message_type: 'chat',
        sender_email: from_email || null,
        sender_name: from_name || 'Customer',
        is_internal: false,
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error creating chat message:', messageError)
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    // Update ticket status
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
    logger.error('Error processing chat webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

