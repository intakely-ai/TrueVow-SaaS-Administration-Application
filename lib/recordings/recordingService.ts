/**
 * Recording Service
 * Utility for creating interaction recordings across all modules
 */

interface CreateRecordingParams {
  tenant_id: string
  interaction_type: 'phone_call' | 'video_call' | 'email' | 'chat' | 'meeting'
  interaction_channel: 'inbound' | 'outbound' | 'email' | 'chat' | 'video'
  module: 'customer_support' | 'customer_success' | 'sales' | 'business_development'
  ticket_id?: string
  lead_id?: string
  task_id?: string
  outcome_id?: string
  truevow_user_id?: string
  truevow_user_name?: string
  truevow_user_email?: string
  law_firm_contact_name?: string
  law_firm_contact_email?: string
  law_firm_contact_phone?: string
  call_sid?: string
  from_number?: string
  to_number?: string
  duration_seconds?: number
  started_at?: string
  ended_at?: string
  recording_url?: string
  recording_storage_path?: string
  recording_format?: string
  recording_size_bytes?: number
  transcript_text?: string
  transcript_language?: string
  transcript_confidence?: number
  email_subject?: string
  email_body?: string
  chat_messages?: any[]
  metadata?: any
}

/**
 * Create an interaction recording
 * Checks if recording is enabled for tenant before creating
 */
export async function createInteractionRecording(params: CreateRecordingParams): Promise<{
  success: boolean
  recording_id?: string
  message?: string
}> {
  try {
    // Check if recording is enabled for this tenant
    const configRes = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/v1/tenants/${params.tenant_id}/recording-config`
    )

    if (!configRes.ok) {
      // Config doesn't exist or error - assume disabled
      return {
        success: false,
        message: 'Recording configuration not found or disabled',
      }
    }

    const config = await configRes.json()

    if (!config.recording_enabled) {
      return {
        success: false,
        message: 'Recording is disabled for this tenant',
      }
    }

    // Check if this interaction type should be recorded
    if (params.interaction_type === 'phone_call' && !config.record_phone_calls) {
      return {
        success: false,
        message: 'Phone call recording is disabled',
      }
    }

    if (params.interaction_type === 'video_call' && !config.record_video_calls) {
      return {
        success: false,
        message: 'Video call recording is disabled',
      }
    }

    if (params.interaction_type === 'chat' && !config.record_chat_conversations) {
      return {
        success: false,
        message: 'Chat recording is disabled',
      }
    }

    if (params.interaction_type === 'email' && !config.record_email_threads) {
      return {
        success: false,
        message: 'Email recording is disabled',
      }
    }

    // Create recording via API
    const recordingRes = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/v1/support/recordings`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      }
    )

    if (!recordingRes.ok) {
      const error = await recordingRes.json()
      console.error('Error creating recording:', error)
      return {
        success: false,
        message: error.error || 'Failed to create recording',
      }
    }

    const result = await recordingRes.json()

    return {
      success: true,
      recording_id: result.recording?.recording_id,
    }
  } catch (error: any) {
    console.error('Error in createInteractionRecording:', error)
    return {
      success: false,
      message: error.message || 'Failed to create recording',
    }
  }
}

/**
 * Create recording for a phone call
 */
export async function createPhoneCallRecording(
  tenantId: string,
  callData: {
    call_sid: string
    from_number: string
    to_number: string
    duration_seconds: number
    recording_url?: string
    transcript_text?: string
    started_at?: string
    ended_at?: string
    module: 'customer_support' | 'customer_success' | 'sales' | 'business_development'
    ticket_id?: string
    lead_id?: string
    truevow_user_id?: string
    truevow_user_name?: string
    truevow_user_email?: string
    law_firm_contact_name?: string
    law_firm_contact_email?: string
    law_firm_contact_phone?: string
  }
) {
  return createInteractionRecording({
    tenant_id: tenantId,
    interaction_type: 'phone_call',
    interaction_channel: callData.from_number ? 'inbound' : 'outbound',
    module: callData.module,
    ticket_id: callData.ticket_id,
    lead_id: callData.lead_id,
    call_sid: callData.call_sid,
    from_number: callData.from_number,
    to_number: callData.to_number,
    duration_seconds: callData.duration_seconds,
    recording_url: callData.recording_url,
    transcript_text: callData.transcript_text,
    started_at: callData.started_at,
    ended_at: callData.ended_at,
    truevow_user_id: callData.truevow_user_id,
    truevow_user_name: callData.truevow_user_name,
    truevow_user_email: callData.truevow_user_email,
    law_firm_contact_name: callData.law_firm_contact_name,
    law_firm_contact_email: callData.law_firm_contact_email,
    law_firm_contact_phone: callData.law_firm_contact_phone,
  })
}

/**
 * Create recording for a video call
 */
export async function createVideoCallRecording(
  tenantId: string,
  videoData: {
    meeting_id: string
    duration_seconds: number
    recording_url?: string
    transcript_text?: string
    started_at?: string
    ended_at?: string
    module: 'customer_support' | 'customer_success' | 'sales' | 'business_development'
    ticket_id?: string
    lead_id?: string
    truevow_user_id?: string
    truevow_user_name?: string
    truevow_user_email?: string
    law_firm_contact_name?: string
    law_firm_contact_email?: string
  }
) {
  return createInteractionRecording({
    tenant_id: tenantId,
    interaction_type: 'video_call',
    interaction_channel: 'video',
    module: videoData.module,
    ticket_id: videoData.ticket_id,
    lead_id: videoData.lead_id,
    call_sid: videoData.meeting_id,
    duration_seconds: videoData.duration_seconds,
    recording_url: videoData.recording_url,
    transcript_text: videoData.transcript_text,
    started_at: videoData.started_at,
    ended_at: videoData.ended_at,
    truevow_user_id: videoData.truevow_user_id,
    truevow_user_name: videoData.truevow_user_name,
    truevow_user_email: videoData.truevow_user_email,
    law_firm_contact_name: videoData.law_firm_contact_name,
    law_firm_contact_email: videoData.law_firm_contact_email,
  })
}

/**
 * Create recording for a chat conversation
 */
export async function createChatRecording(
  tenantId: string,
  chatData: {
    chat_id: string
    messages: any[]
    started_at?: string
    ended_at?: string
    module: 'customer_support' | 'customer_success' | 'sales' | 'business_development'
    ticket_id?: string
    lead_id?: string
    truevow_user_id?: string
    truevow_user_name?: string
    truevow_user_email?: string
    law_firm_contact_name?: string
    law_firm_contact_email?: string
  }
) {
  return createInteractionRecording({
    tenant_id: tenantId,
    interaction_type: 'chat',
    interaction_channel: 'chat',
    module: chatData.module,
    ticket_id: chatData.ticket_id,
    lead_id: chatData.lead_id,
    call_sid: chatData.chat_id,
    started_at: chatData.started_at,
    ended_at: chatData.ended_at,
    chat_messages: chatData.messages,
    truevow_user_id: chatData.truevow_user_id,
    truevow_user_name: chatData.truevow_user_name,
    truevow_user_email: chatData.truevow_user_email,
    law_firm_contact_name: chatData.law_firm_contact_name,
    law_firm_contact_email: chatData.law_firm_contact_email,
  })
}

