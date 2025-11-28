import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'

/**
 * GET /api/v1/support/recordings
 * Get interaction recordings for a tenant or all recordings
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const module = searchParams.get('module') // 'customer_support', 'sales', etc.
    const interactionType = searchParams.get('interaction_type') // 'phone_call', 'video_call', etc.
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Build query
    let query = adminSupabase
      .from('support_interaction_recordings')
      .select(`
        *,
        core_tenants!inner(
          tenant_id,
          firm_name
        ),
        core_users!truevow_user_id(
          user_id,
          full_name,
          email
        )
      `)
      .is('deleted_at', null) // Only non-deleted recordings
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (module) {
      query = query.eq('module', module)
    }

    if (interactionType) {
      query = query.eq('interaction_type', interactionType)
    }

    const { data: recordings, error } = await query

    if (error) {
      console.error('Error fetching recordings:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Get total count
    let countQuery = adminSupabase
      .from('support_interaction_recordings')
      .select('recording_id', { count: 'exact', head: true })
      .is('deleted_at', null)

    if (tenantId) {
      countQuery = countQuery.eq('tenant_id', tenantId)
    }

    if (module) {
      countQuery = countQuery.eq('module', module)
    }

    if (interactionType) {
      countQuery = countQuery.eq('interaction_type', interactionType)
    }

    const { count } = await countQuery

    return NextResponse.json({
      recordings: recordings || [],
      count: count || 0,
      limit,
      offset,
    })
  } catch (error: any) {
    console.error('Error fetching recordings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/recordings
 * Create a new interaction recording
 * Called automatically when a call/chat/interaction occurs
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    // Check if recording is enabled for this tenant
    const { data: config } = await adminSupabase
      .from('tenant_recording_config')
      .select('recording_enabled')
      .eq('tenant_id', body.tenant_id)
      .single()

    if (!config?.recording_enabled) {
      // Recording disabled - don't create recording
      return NextResponse.json({
        success: false,
        message: 'Recording is disabled for this tenant',
      })
    }

    // Prepare recording data
    const recordingData = {
      tenant_id: body.tenant_id,
      interaction_type: body.interaction_type, // 'phone_call', 'video_call', 'email', 'chat'
      interaction_channel: body.interaction_channel, // 'inbound', 'outbound', 'email', 'chat'
      module: body.module, // 'customer_support', 'customer_success', 'sales', 'business_development'
      ticket_id: body.ticket_id || null,
      lead_id: body.lead_id || null,
      task_id: body.task_id || null,
      outcome_id: body.outcome_id || null,
      truevow_user_id: user.id,
      truevow_user_name: user.full_name || user.email,
      truevow_user_email: user.email,
      law_firm_contact_name: body.law_firm_contact_name,
      law_firm_contact_email: body.law_firm_contact_email,
      law_firm_contact_phone: body.law_firm_contact_phone,
      call_sid: body.call_sid,
      from_number: body.from_number,
      to_number: body.to_number,
      duration_seconds: body.duration_seconds,
      started_at: body.started_at || new Date().toISOString(),
      ended_at: body.ended_at,
      recording_url: body.recording_url,
      recording_storage_path: body.recording_storage_path,
      recording_format: body.recording_format,
      recording_size_bytes: body.recording_size_bytes,
      transcript_text: body.transcript_text,
      transcript_language: body.transcript_language || 'en',
      transcript_confidence: body.transcript_confidence,
      email_subject: body.email_subject,
      email_body: body.email_body,
      chat_messages: body.chat_messages,
      metadata: body.metadata || {},
    }

    const { data: recording, error } = await adminSupabase
      .from('support_interaction_recordings')
      .insert(recordingData)
      .select()
      .single()

    if (error) {
      console.error('Error creating recording:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      recording,
    })
  } catch (error: any) {
    console.error('Error creating recording:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

