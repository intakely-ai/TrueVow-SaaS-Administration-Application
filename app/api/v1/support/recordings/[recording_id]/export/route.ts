import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/recordings/[recording_id]/export
 * Export a recording (recording file, transcript, or both)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { recording_id: string } }
) {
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

    const { recording_id } = params
    const body = await request.json()

    // Get recording
    const { data: recording, error: recordingError } = await adminSupabase
      .from('support_interaction_recordings')
      .select('*, core_tenants!inner(tenant_id, firm_name)')
      .eq('recording_id', recording_id)
      .is('deleted_at', null)
      .single()

    if (recordingError || !recording) {
      return NextResponse.json({ error: 'Recording not found' }, { status: 404 })
    }

    // Check if recording has expired
    if (new Date(recording.expires_at) < new Date()) {
      return NextResponse.json(
        { error: 'Recording has expired and cannot be exported' },
        { status: 410 }
      )
    }

    const exportType = body.export_type || 'both' // 'recording', 'transcript', 'both'
    const exportFormat = body.export_format || 'zip' // 'mp3', 'txt', 'json', 'zip'

    // TODO: Generate export file (upload to S3/storage, create download link)
    // For now, return the data directly
    const exportData: any = {
      recording_id,
      tenant_id: recording.tenant_id,
      firm_name: recording.core_tenants?.firm_name,
      interaction_type: recording.interaction_type,
      module: recording.module,
      created_at: recording.created_at,
    }

    if (exportType === 'recording' || exportType === 'both') {
      exportData.recording_url = recording.recording_url
      exportData.recording_format = recording.recording_format
    }

    if (exportType === 'transcript' || exportType === 'both') {
      exportData.transcript_text = recording.transcript_text
      exportData.transcript_language = recording.transcript_language
    }

    // Create export log entry
    const exportLog = {
      recording_id,
      tenant_id: recording.tenant_id,
      export_type: exportType,
      export_format: exportFormat,
      export_file_url: null, // TODO: Generate actual download URL
      exported_by: user.id,
      exported_by_name: user.full_name || user.email,
      exported_by_email: user.email,
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      user_agent: request.headers.get('user-agent'),
    }

    const { data: exportRecord, error: exportError } = await adminSupabase
      .from('support_recording_exports')
      .insert(exportLog)
      .select()
      .single()

    if (exportError) {
      logger.error('Error creating export log:', exportError)
      // Continue anyway - export log is for audit, not critical
    }

    // Update recording export count
    await adminSupabase
      .from('support_interaction_recordings')
      .update({
        export_count: (recording.export_count || 0) + 1,
        last_exported_at: new Date().toISOString(),
        last_exported_by: user.id,
      })
      .eq('recording_id', recording_id)

    return NextResponse.json({
      success: true,
      export_id: exportRecord?.export_id,
      export_data: exportData,
      download_url: exportRecord?.export_file_url, // TODO: Generate actual URL
      expires_at: exportRecord?.export_expires_at,
    })
  } catch (error: any) {
    logger.error('Error exporting recording:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

