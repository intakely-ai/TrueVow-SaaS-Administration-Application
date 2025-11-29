import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { createPhoneCallRecording } from '@/lib/recordings/recordingService'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/calls/webhook
 * Receive Twilio call events and log as conversations
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.formData() // Twilio sends form data
    
    // Parse Twilio webhook data
    const callSid = body.get('CallSid') as string
    const from = body.get('From') as string
    const to = body.get('To') as string
    const callStatus = body.get('CallStatus') as string
    const callDuration = body.get('CallDuration') as string
    const recordingUrl = body.get('RecordingUrl') as string

    if (!callSid || !from || !to) {
      return NextResponse.json({ error: 'Missing required Twilio fields' }, { status: 400 })
    }

    // Find tenant by phone number
    const tenantId = await findTenantByPhoneNumber(to)

    if (!tenantId) {
      logger.warn(`No tenant found for phone number ${to}`)
      // Still log the call, but without tenant association
    }

    // Create ticket for support call
    const ticketNumber = `SUP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(3, '0')}`
    
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .insert({
        tenant_id: tenantId,
        ticket_number: ticketNumber,
        subject: `Support Call from ${from}`,
        description: `Call from ${from} to ${to}\nDuration: ${callDuration}s\nStatus: ${callStatus}${recordingUrl ? `\nRecording: ${recordingUrl}` : ''}`,
        category: 'technical',
        priority: 'medium',
        status: 'open',
      })
      .select()
      .single()

    if (ticketError) {
      logger.error('Error creating ticket from call:', ticketError)
      return NextResponse.json({ error: ticketError.message }, { status: 500 })
    }

    // Add call as message in conversation
    await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticket.ticket_id,
        message_text: `Support call from ${from}\nDuration: ${callDuration}s${recordingUrl ? `\nRecording: ${recordingUrl}` : ''}`,
        message_type: 'call',
        sender_email: null,
        sender_name: from,
        is_internal: false,
        attachments: recordingUrl ? [{ type: 'recording', url: recordingUrl }] : [],
      })

    // Create interaction recording (if enabled for tenant)
    if (tenantId) {
      try {
        // Get current user for TrueVow staff info
        const user = await getCurrentUser()
        
        // Get tenant contact info
        const { data: tenant } = await adminSupabase
          .from('core_tenants')
          .select('primary_contact_name, primary_contact_email, primary_contact_phone')
          .eq('tenant_id', tenantId)
          .single()

        await createPhoneCallRecording(tenantId, {
          call_sid: callSid,
          from_number: from,
          to_number: to,
          duration_seconds: callDuration ? parseInt(callDuration) : 0,
          recording_url: recordingUrl || undefined,
          started_at: new Date().toISOString(),
          ended_at: callStatus === 'completed' ? new Date().toISOString() : undefined,
          module: 'customer_support',
          ticket_id: ticket.ticket_id,
          truevow_user_id: user?.id,
          truevow_user_name: user?.full_name || user?.email,
          truevow_user_email: user?.email,
          law_firm_contact_name: tenant?.primary_contact_name,
          law_firm_contact_email: tenant?.primary_contact_email,
          law_firm_contact_phone: tenant?.primary_contact_phone,
        })
      } catch (recordingError: any) {
        // Don't fail the webhook if recording fails
        logger.error('Error creating recording:', recordingError)
      }
    }

    // TODO: Send notification to assigned team member

    return NextResponse.json({ 
      success: true, 
      ticket_id: ticket.ticket_id 
    })
  } catch (error: any) {
    logger.error('Error processing call webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

// Helper function
async function findTenantByPhoneNumber(phoneNumber: string): Promise<string | null> {
  // Find tenant by phone number in tenant_phone_numbers or core_tenants
  const { data: tenant } = await adminSupabase
    .from('tenant_phone_numbers')
    .select('tenant_id')
    .eq('phone_number', phoneNumber)
    .is('deleted_at', null)
    .single()

  return tenant?.tenant_id || null
}

