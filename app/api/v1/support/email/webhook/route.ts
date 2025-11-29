import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { parseEmail, extractTicketNumber, extractName, extractTenantId } from '@/lib/email/parser'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/email/webhook
 * Receive incoming emails via SendGrid Inbound Parse webhook
 * 
 * SendGrid Inbound Parse sends emails as form-data (multipart/form-data)
 * This endpoint handles both JSON (for testing) and form-data (production)
 * 
 * SendGrid Inbound Parse webhook format:
 * - from: sender email
 * - to: recipient email
 * - subject: email subject
 * - text: plain text body
 * - html: HTML body (optional)
 * - headers: email headers (JSON string)
 * - attachments: number of attachments
 * - attachment-info: JSON string with attachment metadata
 * - attachment1, attachment2, ...: actual attachment files
 */
export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || ''
    
    let emailData: any = {}
    
    // Handle SendGrid Inbound Parse format (multipart/form-data)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      
      // Extract email fields from form data
      emailData = {
        from: formData.get('from')?.toString() || '',
        to: formData.get('to')?.toString() || '',
        subject: formData.get('subject')?.toString() || '',
        text: formData.get('text')?.toString() || formData.get('text-plain')?.toString() || '',
        html: formData.get('html')?.toString() || formData.get('text-html')?.toString() || '',
        headers: formData.get('headers') ? JSON.parse(formData.get('headers')!.toString()) : {},
        replyTo: formData.get('reply-to')?.toString(),
        envelope: formData.get('envelope') ? JSON.parse(formData.get('envelope')!.toString()) : {},
      }
      
      // Handle attachments
      const attachmentCount = parseInt(formData.get('attachments')?.toString() || '0')
      const attachmentInfo = formData.get('attachment-info') 
        ? JSON.parse(formData.get('attachment-info')!.toString()) 
        : {}
      
      const attachments: any[] = []
      for (let i = 1; i <= attachmentCount; i++) {
        const attachment = formData.get(`attachment${i}`)
        const info = attachmentInfo[i - 1] || {}
        
        if (attachment instanceof File) {
          const buffer = await attachment.arrayBuffer()
          attachments.push({
            filename: info.filename || attachment.name,
            content: Buffer.from(buffer).toString('base64'),
            type: info.type || attachment.type,
            size: attachment.size,
          })
        }
      }
      
      emailData.attachments = attachments
    } else {
      // Handle JSON format (for testing)
      const body = await request.json()
      emailData = parseEmail(body)
    }

    const { from, to, subject, text, html, attachments, headers, replyTo } = emailData

    if (!from || !subject || !text) {
      return NextResponse.json({ error: 'Missing required email fields: from, subject, text' }, { status: 400 })
    }

    // Extract tenant_id from email (e.g., support+tenant-123@truevow.law)
    // Or match by from email address
    const tenantId = extractTenantId(to) || await findTenantByEmail(from)

    if (!tenantId) {
      // Create unassigned ticket if tenant not found
      logger.warn(`No tenant found for email from ${from} to ${to}`)
    }

    // Check if this is a reply to existing ticket
    // Method 1: Look for ticket number in subject, email headers, or reply-to address
    const ticketNumber = extractTicketNumber(subject, headers) || extractTicketNumber(replyTo || '', headers)
    
    // Method 2: Check In-Reply-To and References headers (standard email threading)
    const inReplyTo = headers?.['in-reply-to'] || headers?.['In-Reply-To'] || ''
    const references = headers?.['references'] || headers?.['References'] || ''
    
    let ticketId: string | null = null

    // First, try ticket number
    if (ticketNumber) {
      const { data: existingTicket } = await adminSupabase
        .from('support_tickets')
        .select('ticket_id, tenant_id')
        .eq('ticket_number', ticketNumber)
        .is('deleted_at', null)
        .single()

      if (existingTicket) {
        ticketId = existingTicket.ticket_id
      }
    }

    // If not found, try to find by email thread (In-Reply-To or References)
    if (!ticketId && (inReplyTo || references)) {
      // Look for previous messages with matching email message IDs
      const messageIds = [inReplyTo, ...(references ? references.split(' ') : [])].filter(Boolean)
      
      for (const messageId of messageIds) {
        // Find message by email message ID in metadata
        const { data: previousMessage } = await adminSupabase
          .from('support_messages')
          .select('ticket_id')
          .contains('metadata', { email_message_id: messageId })
          .limit(1)
          .single()

        if (previousMessage) {
          // Verify ticket still exists
          const { data: ticket } = await adminSupabase
            .from('support_tickets')
            .select('ticket_id, tenant_id')
            .eq('ticket_id', previousMessage.ticket_id)
            .is('deleted_at', null)
            .single()

          if (ticket) {
            ticketId = ticket.ticket_id
            break
          }
        }
      }
    }

    // Method 3: Try to find by sender email and recent tickets
    if (!ticketId && from) {
      // Look for open tickets from this sender in the last 7 days
      const { data: recentTicket } = await adminSupabase
        .from('support_tickets')
        .select('ticket_id, tenant_id')
        .eq('reporter_email', from)
        .in('status', ['open', 'in_progress'])
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (recentTicket) {
        ticketId = recentTicket.ticket_id
      }
    }

    // Create new ticket if not a reply
    if (!ticketId) {
      const newTicketNumber = `SUP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(3, '0')}`
      
      // Check for CS territory assignment for auto-assignment
      let assignedTo: string | null = null
      if (tenantId) {
        const { data: territory } = await adminSupabase
          .from('support_cs_territory_assignments')
          .select('cs_manager_id, solutions_engineer_id, cs_rep_id, auto_assign_tickets')
          .eq('tenant_id', tenantId)
          .eq('is_active', true)
          .single()

        if (territory && territory.auto_assign_tickets) {
          assignedTo = territory.cs_manager_id || territory.solutions_engineer_id || territory.cs_rep_id || null
        }
      }
      
      const { data: newTicket, error: ticketError } = await adminSupabase
        .from('support_tickets')
        .insert({
          tenant_id: tenantId,
          ticket_number: newTicketNumber,
          subject: subject,
          description: text,
          category: 'other',
          priority: 'medium',
          status: 'open',
          assigned_to: assignedTo,
          customer_email: from,
        })
        .select()
        .single()

      if (ticketError) {
        logger.error('Error creating ticket from email:', ticketError)
        return NextResponse.json({ error: ticketError.message }, { status: 500 })
      }

      ticketId = newTicket.ticket_id

      // Initialize SLA tracking for new ticket
      try {
        const slaResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/v1/support/sla/initialize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.INTERNAL_API_KEY || 'internal-key'}`,
          },
          body: JSON.stringify({
            ticket_id: ticketId,
            priority: 'P3', // Default to P3 for email tickets
          }),
        })

        if (!slaResponse.ok) {
          logger.error('Failed to initialize SLA tracking:', await slaResponse.text())
        }
      } catch (slaError) {
        logger.error('Error initializing SLA:', slaError)
        // Don't fail email processing if SLA init fails
      }
    }

    // Add message to conversation thread
    const { data: message, error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text: text,
        message_html: html || null,
        message_type: ticketId ? 'reply' : 'initial',
        sender_email: from,
        sender_name: extractName(from, headers),
        is_internal: false, // Customer message
        attachments: attachments || [],
        metadata: {
          email_headers: headers,
          reply_to: replyTo,
          email_message_id: headers?.['message-id'] || headers?.['Message-ID'] || null,
          in_reply_to: inReplyTo,
          references: references,
        },
      })
      .select()
      .single()

    if (messageError) {
      logger.error('Error creating message:', messageError)
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    // Log email
    await adminSupabase
      .from('support_email_logs')
      .insert({
        ticket_id: ticketId,
        from_email: from,
        to_email: to,
        subject: subject,
        body: text,
        body_html: html || null,
        direction: 'inbound',
        sendgrid_message_id: headers?.['x-sg-message-id'] || null,
      })

    // Update ticket status to open if it was closed
    await adminSupabase
      .from('support_tickets')
      .update({
        status: 'open',
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('ticket_id', ticketId)

    // Send notification to assigned team member
    const { data: ticket } = await adminSupabase
      .from('support_tickets')
      .select('assigned_to_user_id, ticket_number')
      .eq('ticket_id', ticketId)
      .single()

    if (ticket?.assigned_to_user_id) {
      await adminSupabase.from('support_notifications').insert({
        user_id: ticket.assigned_to_user_id,
        ticket_id: ticketId,
        notification_type: 'new_message',
        message: `New message in ticket ${ticket.ticket_number}`,
        is_read: false,
      })
    }

    return NextResponse.json({ 
      success: true, 
      ticket_id: ticketId,
      ticket_number: ticket?.ticket_number,
      message_id: message.message_id 
    })
  } catch (error: any) {
    logger.error('Error processing email webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

// Helper functions
async function findTenantByEmail(email: string): Promise<string | null> {
  // Find tenant by primary contact email
  const { data: tenant } = await adminSupabase
    .from('core_tenants')
    .select('tenant_id')
    .eq('primary_contact_email', email)
    .is('deleted_at', null)
    .single()

  return tenant?.tenant_id || null
}

