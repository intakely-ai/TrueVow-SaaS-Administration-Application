import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/webhooks/facebook
 * Receive Facebook messages and create/update conversations
 * 
 * This endpoint should be called by Facebook Messenger webhook
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Facebook webhook format (simplified)
    const {
      tenant_id,
      page_id,
      sender_id,
      sender_name,
      message_text,
      timestamp,
    } = body

    if (!tenant_id || !message_text) {
      return NextResponse.json({ error: 'Missing required fields: tenant_id, message_text' }, { status: 400 })
    }

    // Find existing ticket by Facebook sender_id
    let ticketId: string | null = null

    const { data: existingTicket } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id')
      .eq('tenant_id', tenant_id)
      .eq('facebook_sender_id', sender_id) // TODO: Add facebook_sender_id column if needed
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (existingTicket) {
      ticketId = existingTicket.ticket_id
    }

    // Create new ticket if not found
    if (!ticketId) {
      const ticketNumber = `SUP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(3, '0')}`
      
      const { data: newTicket, error: ticketError } = await adminSupabase
        .from('support_tickets')
        .insert({
          tenant_id: tenant_id,
          ticket_number: ticketNumber,
          subject: `Facebook Message from ${sender_name || 'Customer'}`,
          description: message_text,
          category: 'other',
          priority: 'medium',
          status: 'open',
          channel: 'facebook', // Mark as Facebook channel
          facebook_sender_id: sender_id, // TODO: Add column if needed
        })
        .select()
        .single()

      if (ticketError) {
        logger.error('Error creating ticket from Facebook:', ticketError)
        return NextResponse.json({ error: ticketError.message }, { status: 500 })
      }

      ticketId = newTicket.ticket_id
    }

    // Add Facebook message to conversation
    const { data: message, error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text: message_text,
        message_type: 'facebook',
        sender_email: null,
        sender_name: sender_name || 'Facebook User',
        is_internal: false,
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error creating Facebook message:', messageError)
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
    logger.error('Error processing Facebook webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

