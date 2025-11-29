import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/webhooks/form
 * Receive form submissions and create tickets
 * 
 * This endpoint should be called by form submissions (contact forms, demo requests, etc.)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    const {
      tenant_id,
      form_type, // 'contact', 'demo_request', 'support', etc.
      name,
      email,
      phone,
      subject,
      message,
      metadata, // Additional form data
    } = body

    if (!tenant_id || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields: tenant_id, email, message' }, { status: 400 })
    }

    // Create ticket from form submission
    const ticketNumber = `SUP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(3, '0')}`
    
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .insert({
        tenant_id: tenant_id,
        ticket_number: ticketNumber,
        subject: subject || `${form_type} form submission from ${name || email}`,
        description: message,
        category: form_type === 'support' ? 'technical' : 'other',
        priority: form_type === 'demo_request' ? 'high' : 'medium',
        status: 'open',
        channel: 'form', // Mark as form channel
        reporter_email: email,
      })
      .select()
      .single()

    if (ticketError) {
      logger.error('Error creating ticket from form:', ticketError)
      return NextResponse.json({ error: ticketError.message }, { status: 500 })
    }

    // Add form submission as first message
    const { data: message, error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticket.ticket_id,
        message_text: message,
        message_type: 'form',
        sender_email: email,
        sender_name: name || email,
        is_internal: false,
        attachments: metadata ? [{ type: 'form_data', data: metadata }] : [],
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error creating form message:', messageError)
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    // TODO: Send notification to assigned team member
    // TODO: If demo_request, trigger onboarding workflow

    return NextResponse.json({ 
      success: true, 
      ticket_id: ticket.ticket_id,
      message_id: message.message_id 
    })
  } catch (error: any) {
    logger.error('Error processing form webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

