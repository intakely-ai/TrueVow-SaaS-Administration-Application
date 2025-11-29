import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/tickets/[id]/reply/facebook
 * Send Facebook message reply to a conversation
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
    const { message, facebook_page_id, recipient_id } = body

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

    const pageId = facebook_page_id || ticket.metadata?.facebook_page_id
    const recipientId = recipient_id || ticket.metadata?.facebook_recipient_id

    if (!pageId || !recipientId) {
      return NextResponse.json(
        { error: 'Missing facebook_page_id or recipient_id' },
        { status: 400 }
      )
    }

    // Get Facebook access token from integrations
    const { data: facebookIntegration, error: integrationError } = await adminSupabase
      .from('tenant_integrations')
      .select('api_key_encrypted, configuration')
      .eq('tenant_id', ticket.tenant_id)
      .eq('integration_type', 'other')
      .eq('integration_name', 'Facebook Messenger')
      .is('deleted_at', null)
      .single()

    if (integrationError || !facebookIntegration?.api_key_encrypted) {
      return NextResponse.json(
        { error: 'Facebook integration not configured for this tenant' },
        { status: 400 }
      )
    }

    // Decrypt API key
    const { decrypt, isEncrypted } = await import('@/lib/encryption')
    let accessToken = facebookIntegration.api_key_encrypted
    if (isEncrypted(accessToken)) {
      accessToken = decrypt(accessToken)
    }

    // Send message via Facebook Graph API
    const graphApiUrl = `https://graph.facebook.com/v18.0/${pageId}/messages`
    
    try {
      const facebookResponse = await fetch(graphApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipient: {
            id: recipientId,
          },
          message: {
            text: message,
          },
          access_token: accessToken,
        }),
      })

      if (!facebookResponse.ok) {
        const errorText = await facebookResponse.text()
        logger.error('Facebook Graph API error:', errorText)
        return NextResponse.json(
          { error: `Facebook API error: ${errorText}` },
          { status: 500 }
        )
      }

      const facebookData = await facebookResponse.json()
      
      // Add message to conversation thread
      const { data: messageRecord, error: messageError } = await adminSupabase
        .from('support_messages')
        .insert({
          ticket_id: ticketId,
          message_text: message,
          message_type: 'facebook',
          sender_id: user.id,
          sender_email: user.email || '',
          sender_name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Support Agent',
          is_internal: false,
          metadata: {
            facebook_message_id: facebookData.message_id,
            facebook_recipient_id: recipientId,
            facebook_page_id: pageId,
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

      return NextResponse.json({
        success: true,
        message_id: messageRecord.message_id,
        facebook_message_id: facebookData.message_id,
      })
    } catch (error: any) {
      logger.error('Error sending Facebook message:', error)
      return NextResponse.json({ error: error.message || 'Failed to send Facebook message' }, { status: 500 })
    }
  } catch (error: any) {
    logger.error('Error sending Facebook reply:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

