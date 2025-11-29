import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { createVideoCallRecording } from '@/lib/recordings/recordingService'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/support/video/zoom/webhook
 * Receive Zoom webhook events (meeting ended, recording available)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const event = body.event

    // Handle meeting ended event
    if (event === 'meeting.ended') {
      const meeting = body.payload?.object
      const meetingId = meeting?.id
      const duration = meeting?.duration || 0
      const startTime = meeting?.start_time
      const endTime = meeting?.end_time

      // Find meeting in database
      const { data: meetingRecord } = await adminSupabase
        .from('sales_meetings')
        .select('*, sales_leads:lead_id(tenant_id, firm_name, contact_name, contact_email)')
        .eq('meeting_url', `https://zoom.us/j/${meetingId}`)
        .or(`meeting_id.eq.${meetingId},metadata->>zoom_meeting_id.eq.${meetingId}`)
        .single()

      if (meetingRecord) {
        const tenantId = meetingRecord.sales_leads?.tenant_id || meetingRecord.tenant_id

        if (tenantId) {
          // Create video call recording
          await createVideoCallRecording(tenantId, {
            meeting_id: meetingId,
            duration_seconds: duration,
            started_at: startTime,
            ended_at: endTime,
            module: 'customer_support', // Could be determined from meeting type
            ticket_id: meetingRecord.ticket_id,
            lead_id: meetingRecord.lead_id,
            law_firm_contact_name: meetingRecord.sales_leads?.contact_name,
            law_firm_contact_email: meetingRecord.sales_leads?.contact_email,
          })
        }
      }
    }

    // Handle recording available event
    if (event === 'recording.completed') {
      const recording = body.payload?.object
      const meetingId = recording?.meeting_id
      const recordingFiles = recording?.recording_files || []

      // Find meeting
      const { data: meetingRecord } = await adminSupabase
        .from('sales_meetings')
        .select('*, sales_leads:lead_id(tenant_id)')
        .or(`meeting_id.eq.${meetingId},metadata->>zoom_meeting_id.eq.${meetingId}`)
        .single()

      if (meetingRecord) {
        const tenantId = meetingRecord.sales_leads?.tenant_id || meetingRecord.tenant_id

        if (tenantId) {
          // Find recording URL (prefer video, then audio)
          const videoFile = recordingFiles.find((f: any) => f.file_type === 'MP4')
          const audioFile = recordingFiles.find((f: any) => f.file_type === 'M4A')
          const recordingUrl = videoFile?.download_url || audioFile?.download_url

          // Update existing recording with URL
          if (recordingUrl) {
            await adminSupabase
              .from('support_interaction_recordings')
              .update({
                recording_url: recordingUrl,
                recording_format: videoFile ? 'mp4' : 'm4a',
              })
              .eq('call_sid', meetingId)
              .eq('tenant_id', tenantId)
          }
        }
      }
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error processing Zoom webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

