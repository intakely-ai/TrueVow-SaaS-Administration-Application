import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { createChatRecording } from '@/lib/recordings/recordingService'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/tickets/[id]/reply/chat
 * Send chat reply to a conversation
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
    const { message, chat_session_id, tenant_id } = body

    if (!message) {
      return NextResponse.json({ error: 'Missing required field: message' }, { status: 400 })
    }

    // Get ticket info
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('ticket_number, tenant_id, metadata')
      .eq('ticket_id', ticketId)
      .is('deleted_at', null)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    const sessionId = chat_session_id || ticket.metadata?.chat_session_id
    const tenantId = tenant_id || ticket.tenant_id

    if (!sessionId || !tenantId) {
      return NextResponse.json(
        { error: 'Missing chat_session_id or tenant_id' },
        { status: 400 }
      )
    }

    // Send chat message to Tenant App
    // The Tenant App will handle delivering the message to the customer's chat widget
    const tenantAppUrl = process.env.TENANT_APP_API_URL || 'https://api.truevow.law'
    
    try {
      const chatResponse = await fetch(`${tenantAppUrl}/api/v1/chat/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Tenant-ID': tenantId,
        },
        body: JSON.stringify({
          session_id: sessionId,
          message: message,
          sender_type: 'support_agent',
          sender_id: user.id,
          sender_name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Support Agent',
        }),
      })

      if (!chatResponse.ok) {
        const errorText = await chatResponse.text()
        logger.error('Failed to send chat message to Tenant App:', errorText)
        // Don't fail the request, just log the error
      }
    } catch (error: any) {
      logger.error('Error sending chat message:', error)
      // Don't fail the request, just log the error
    }

    // Add message to conversation thread
    const { data: messageRecord, error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text: message,
        message_type: 'chat',
        sender_id: user.id,
        sender_email: user.email || '',
        sender_name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Support Agent',
        is_internal: false,
        metadata: {
          chat_session_id: sessionId,
          tenant_id: tenantId,
        },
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

    // Check if chat session ended (create recording if enabled)
    // This is a simplified check - in production, you'd track chat session state
    const { data: chatMessages } = await adminSupabase
      .from('support_messages')
      .select('*')
      .eq('ticket_id', ticketId)
      .eq('message_type', 'chat')
      .order('created_at', { ascending: false })
      .limit(1)

    // If this is the last message in a chat session, create recording
    // TODO: Implement proper chat session tracking
    if (chatMessages && chatMessages.length > 0) {
      try {
        // Get all messages for this chat session
        const { data: allChatMessages } = await adminSupabase
          .from('support_messages')
          .select('*')
          .eq('ticket_id', ticketId)
          .eq('message_type', 'chat')
          .order('created_at', { ascending: true })

        // Get tenant contact info
        const { data: tenant } = await adminSupabase
          .from('core_tenants')
          .select('primary_contact_name, primary_contact_email')
          .eq('tenant_id', tenantId)
          .single()

        if (allChatMessages && allChatMessages.length > 0) {
          const firstMessage = allChatMessages[0]
          const lastMessage = allChatMessages[allChatMessages.length - 1]

          await createChatRecording(tenantId, {
            chat_id: sessionId,
            messages: allChatMessages.map((m: any) => ({
              sender: m.sender_name || m.sender_email,
              message: m.message_text,
              timestamp: m.created_at,
              is_internal: m.is_internal,
            })),
            started_at: firstMessage.created_at,
            ended_at: lastMessage.created_at,
            module: 'customer_support',
            ticket_id: ticketId,
            truevow_user_id: user.id,
            truevow_user_name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Support Agent',
            truevow_user_email: user.email,
            law_firm_contact_name: tenant?.primary_contact_name,
            law_firm_contact_email: tenant?.primary_contact_email,
          })
        }
      } catch (recordingError: any) {
        // Don't fail the request if recording fails
        logger.error('Error creating chat recording:', recordingError)
      }
    }

    return NextResponse.json({
      success: true,
      message_id: messageRecord.message_id,
    })
  } catch (error: any) {
    logger.error('Error sending chat reply:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

