import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'

/**
 * GET /api/v1/tenants/[tenant_id]/recording-config
 * Get recording configuration for a tenant
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_TENANTS)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { tenant_id } = params

    // Get recording config
    const { data: config, error } = await adminSupabase
      .from('tenant_recording_config')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No config exists, return default
        return NextResponse.json({
          tenant_id,
          recording_enabled: false,
          consent_provided: false,
          record_phone_calls: true,
          record_video_calls: true,
          record_email_threads: false,
          record_chat_conversations: true,
          retention_days: 7,
          grace_period_hours: 48,
        })
      }
      console.error('Error fetching recording config:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(config)
  } catch (error: any) {
    console.error('Error fetching recording config:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PUT /api/v1/tenants/[tenant_id]/recording-config
 * Update recording configuration for a tenant
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasEditPermission = await hasPermission(user.id, Permissions.EDIT_TENANTS)
    if (!hasEditPermission) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { tenant_id } = params
    const body = await request.json()

    // Validate required fields if enabling recording
    if (body.recording_enabled && !body.consent_provided) {
      return NextResponse.json(
        { error: 'Written consent is required before enabling recording' },
        { status: 400 }
      )
    }

    if (body.recording_enabled && !body.consent_document_url) {
      return NextResponse.json(
        { error: 'Consent document URL is required' },
        { status: 400 }
      )
    }

    // Prepare update data
    const updateData: any = {
      tenant_id,
      recording_enabled: body.recording_enabled || false,
      consent_provided: body.consent_provided || false,
      consent_document_url: body.consent_document_url,
      consent_signed_date: body.consent_signed_date ? new Date(body.consent_signed_date) : null,
      consent_signed_by: body.consent_signed_by,
      consent_signed_email: body.consent_signed_email,
      record_phone_calls: body.record_phone_calls ?? true,
      record_video_calls: body.record_video_calls ?? true,
      record_email_threads: body.record_email_threads ?? false,
      record_chat_conversations: body.record_chat_conversations ?? true,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    // Check if config exists
    const { data: existing } = await adminSupabase
      .from('tenant_recording_config')
      .select('config_id')
      .eq('tenant_id', tenant_id)
      .single()

    let result
    if (existing) {
      // Update existing
      const { data, error } = await adminSupabase
        .from('tenant_recording_config')
        .update(updateData)
        .eq('tenant_id', tenant_id)
        .select()
        .single()

      if (error) {
        console.error('Error updating recording config:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      result = data
    } else {
      // Create new
      updateData.created_by = user.id
      const { data, error } = await adminSupabase
        .from('tenant_recording_config')
        .insert(updateData)
        .select()
        .single()

      if (error) {
        console.error('Error creating recording config:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      result = data
    }

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error updating recording config:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

