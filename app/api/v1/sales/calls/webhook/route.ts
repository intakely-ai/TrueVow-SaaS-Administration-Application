import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { createPhoneCallRecording } from '@/lib/recordings/recordingService'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/sales/calls/webhook
 * Receive Twilio call events for sales calls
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

    // Only process completed calls
    if (callStatus !== 'completed') {
      return NextResponse.json({ success: true, message: 'Call not completed yet' })
    }

    // Find tenant by phone number or from call metadata
    const tenantId = await findTenantByPhoneNumber(to)

    if (!tenantId) {
      logger.warn(`No tenant found for phone number ${to}`)
      return NextResponse.json({ success: true, message: 'No tenant found' })
    }

    // Get current user (sales rep)
    const user = await getCurrentUser()

    // Get lead/tenant info
    const { data: tenant } = await adminSupabase
      .from('core_tenants')
      .select('primary_contact_name, primary_contact_email, primary_contact_phone')
      .eq('tenant_id', tenantId)
      .single()

    // Find related lead if available
    const { data: lead } = await adminSupabase
      .from('sales_leads')
      .select('lead_id')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    // Create sales call recording
    await createPhoneCallRecording(tenantId, {
      call_sid: callSid,
      from_number: from,
      to_number: to,
      duration_seconds: callDuration ? parseInt(callDuration) : 0,
      recording_url: recordingUrl || undefined,
      started_at: new Date().toISOString(),
      ended_at: callStatus === 'completed' ? new Date().toISOString() : undefined,
      module: 'sales',
      lead_id: lead?.lead_id,
      truevow_user_id: user?.id,
      truevow_user_name: user?.full_name || user?.email,
      truevow_user_email: user?.email,
      law_firm_contact_name: tenant?.primary_contact_name,
      law_firm_contact_email: tenant?.primary_contact_email,
      law_firm_contact_phone: tenant?.primary_contact_phone,
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error processing sales call webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

// Helper function
async function findTenantByPhoneNumber(phoneNumber: string): Promise<string | null> {
  const { data: tenant } = await adminSupabase
    .from('tenant_phone_numbers')
    .select('tenant_id')
    .eq('phone_number', phoneNumber)
    .is('deleted_at', null)
    .single()

  return tenant?.tenant_id || null
}

