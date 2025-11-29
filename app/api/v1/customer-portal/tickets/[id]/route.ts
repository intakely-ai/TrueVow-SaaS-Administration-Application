import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import crypto from 'crypto'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/customer-portal/tickets/[id]
 * Get a single ticket with messages (requires session token)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 })
    }

    const sessionToken = authHeader.replace('Bearer ', '')
    const sessionTokenHash = crypto.createHash('sha256').update(sessionToken).digest('hex')

    // Validate session
    const { data: session, error: sessionError } = await adminSupabase
      .from('customer_portal_sessions')
      .select('tenant_id, customer_email, expires_at')
      .eq('access_token_hash', sessionTokenHash)
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .single()

    if (sessionError || !session) {
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 })
    }

    const ticketId = params.id

    // Get ticket (verify it belongs to customer)
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select(`
        *,
        assigned_to_user:assigned_to (
          first_name,
          last_name,
          email
        )
      `)
      .eq('ticket_id', ticketId)
      .eq('tenant_id', session.tenant_id)
      .eq('customer_email', session.customer_email)
      .is('deleted_at', null)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Get messages (only non-internal messages for customers)
    const { data: messages, error: messagesError } = await adminSupabase
      .from('support_ticket_messages')
      .select('*')
      .eq('ticket_id', ticketId)
      .eq('is_internal', false)  // Customers can't see internal notes
      .order('created_at', { ascending: true })

    if (messagesError) {
      logger.error('Error fetching messages:', messagesError)
      return NextResponse.json({ error: messagesError.message }, { status: 500 })
    }

    return NextResponse.json({
      ticket,
      messages: messages || [],
    })
  } catch (error: any) {
    logger.error('Error fetching ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/customer-portal/tickets/[id]/reply
 * Customer replies to their ticket
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 })
    }

    const sessionToken = authHeader.replace('Bearer ', '')
    const sessionTokenHash = crypto.createHash('sha256').update(sessionToken).digest('hex')

    // Validate session
    const { data: session, error: sessionError } = await adminSupabase
      .from('customer_portal_sessions')
      .select('tenant_id, customer_email, expires_at')
      .eq('access_token_hash', sessionTokenHash)
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .single()

    if (sessionError || !session) {
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 })
    }

    const ticketId = params.id
    const body = await request.json()
    const { message } = body

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    // Verify ticket belongs to customer
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, status')
      .eq('ticket_id', ticketId)
      .eq('tenant_id', session.tenant_id)
      .eq('customer_email', session.customer_email)
      .is('deleted_at', null)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Add message
    const { data: newMessage, error: messageError } = await adminSupabase
      .from('support_ticket_messages')
      .insert({
        ticket_id: ticketId,
        message_text: message.trim(),
        sender_email: session.customer_email,
        sender_name: session.customer_email,  // TODO: Get from customer profile
        is_internal: false,
        message_type: 'reply',
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error adding message:', messageError)
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    // Update ticket status to "in_progress" if it was resolved/closed
    if (ticket.status === 'resolved' || ticket.status === 'closed') {
      await adminSupabase
        .from('support_tickets')
        .update({
          status: 'in_progress',
          updated_at: new Date().toISOString(),
        })
        .eq('ticket_id', ticketId)
    } else {
      // Just update the timestamp
      await adminSupabase
        .from('support_tickets')
        .update({ updated_at: new Date().toISOString() })
        .eq('ticket_id', ticketId)
    }

    return NextResponse.json({ message: newMessage }, { status: 201 })
  } catch (error: any) {
    logger.error('Error replying to ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

