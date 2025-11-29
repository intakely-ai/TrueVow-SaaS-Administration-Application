import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { GmailClient } from '@/lib/integrations/email/gmail'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/email/gmail/parse
 * Parse Gmail message and convert to support ticket
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_TICKETS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to create tickets from email' }, { status: 403 })
    }

    const body = await request.json()
    const { messageId, accessToken, tenantId } = body

    if (!messageId || !accessToken) {
      return NextResponse.json({ error: 'Missing required fields: messageId, accessToken' }, { status: 400 })
    }

    const gmailClient = new GmailClient({ accessToken })
    const emailData = await gmailClient.convertEmailToTicket(messageId)

    // Extract email address from "Name <email@example.com>" format
    const fromEmail = emailData.from.match(/<(.+)>/)?.[1] || emailData.from

    // Find or create contact
    let contactId: string | null = null
    const { data: existingContact } = await adminSupabase
      .from('core_contacts')
      .select('contact_id')
      .eq('email', fromEmail)
      .eq('tenant_id', tenantId)
      .single()

    if (existingContact) {
      contactId = existingContact.contact_id
    } else {
      // Create new contact
      const { data: newContact } = await adminSupabase
        .from('core_contacts')
        .insert({
          tenant_id: tenantId,
          email: fromEmail,
          first_name: emailData.from.split(' ')[0] || 'Unknown',
          last_name: emailData.from.split(' ').slice(1).join(' ') || '',
        })
        .select('contact_id')
        .single()

      if (newContact) {
        contactId = newContact.contact_id
      }
    }

    // Generate ticket number
    const ticketNumber = `SUP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(3, '0')}`

    // Create ticket
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .insert({
        tenant_id: tenantId,
        ticket_number: ticketNumber,
        subject: emailData.subject || 'No Subject',
        description: emailData.body,
        status: 'open',
        priority: 'medium',
        category: 'email',
        customer_email: fromEmail,
        source: 'email',
        source_id: messageId,
        source_thread_id: emailData.threadId,
      })
      .select()
      .single()

    if (ticketError) {
      logger.error('Error creating ticket:', ticketError)
      return NextResponse.json({ error: ticketError.message }, { status: 500 })
    }

    // Create initial message
    await adminSupabase
      .from('support_ticket_messages')
      .insert({
        ticket_id: ticket.ticket_id,
        message_text: emailData.body,
        sender_email: fromEmail,
        sender_name: emailData.from,
        message_type: 'customer_message',
        is_internal: false,
      })

    return NextResponse.json({
      success: true,
      ticket: {
        ticket_id: ticket.ticket_id,
        ticket_number: ticket.ticket_number,
        subject: ticket.subject,
      },
      contact_id: contactId,
    })
  } catch (error: any) {
    logger.error('Error parsing Gmail message:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

