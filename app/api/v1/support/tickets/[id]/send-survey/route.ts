import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { sendEmail } from '@/lib/email/sender'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/tickets/[id]/send-survey
 * Send a CSAT/NPS survey to a customer after ticket resolution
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

    // Check permission
    const hasReplyPermission = await hasPermission(user.id, Permissions.REPLY_TO_TICKETS)
    if (!hasReplyPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to send surveys' }, { status: 403 })
    }

    const ticketId = params.id
    const body = await request.json()
    const { survey_type = 'csat' } = body

    // Get ticket details
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select(`
        *,
        core_tenants!inner (
          tenant_id,
          firm_name,
          primary_email
        )
      `)
      .eq('ticket_id', ticketId)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Only send survey if ticket is resolved/closed
    if (ticket.status !== 'resolved' && ticket.status !== 'closed') {
      return NextResponse.json({ error: 'Survey can only be sent for resolved or closed tickets' }, { status: 400 })
    }

    // Check if survey already sent
    const { data: existingSurvey } = await adminSupabase
      .from('support_csat_surveys')
      .select('survey_id')
      .eq('ticket_id', ticketId)
      .not('survey_sent_at', 'is', null)
      .single()

    if (existingSurvey) {
      return NextResponse.json({ error: 'Survey already sent for this ticket' }, { status: 400 })
    }

    // Get customer email
    const customerEmail = ticket.customer_email || ticket.core_tenants?.primary_email
    if (!customerEmail) {
      return NextResponse.json({ error: 'Customer email not found' }, { status: 400 })
    }

    // Create survey record (marked as sent, not yet completed)
    const { data: survey, error: surveyError } = await adminSupabase
      .from('support_csat_surveys')
      .insert({
        ticket_id: ticketId,
        survey_type,
        rating: 0, // Placeholder, will be updated when customer responds
        customer_email: customerEmail,
        customer_name: ticket.customer_name || ticket.core_tenants?.firm_name,
        tenant_id: ticket.tenant_id,
        agent_id: ticket.assigned_to,
        ticket_number: ticket.ticket_number,
        survey_sent_at: new Date().toISOString(),
        survey_channel: 'email',
      })
      .select()
      .single()

    if (surveyError) {
      logger.error('Error creating survey record:', surveyError)
      return NextResponse.json({ error: surveyError.message }, { status: 500 })
    }

    // Send survey email
    const surveyUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://app.truevow.com'}/survey/${survey.survey_id}`
    
    const emailSubject = survey_type === 'csat' 
      ? `How was your experience with TrueVow Support?`
      : survey_type === 'nps'
      ? `How likely are you to recommend TrueVow?`
      : `How easy was it to resolve your issue?`

    const emailBody = `
      <h2>Thank you for contacting TrueVow Support!</h2>
      <p>We'd love to hear about your experience. Please take a moment to share your feedback:</p>
      <p><a href="${surveyUrl}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Take Survey</a></p>
      <p>Or copy and paste this link: ${surveyUrl}</p>
      <p>Thank you!</p>
    `

    try {
      await sendEmail({
        to: customerEmail,
        subject: emailSubject,
        html: emailBody,
        from: process.env.SUPPORT_EMAIL || 'support@truevow.com',
      })
    } catch (emailError) {
      logger.error('Error sending survey email:', emailError)
      // Don't fail the request, survey record is created
    }

    return NextResponse.json({ 
      survey,
      message: 'Survey sent successfully',
      survey_url: surveyUrl,
    })
  } catch (error: any) {
    logger.error('Error sending survey:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}


