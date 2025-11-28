/**
 * Call Logger Utility
 * Logs Twilio calls to support tickets
 */

import { adminSupabase } from '@/lib/supabaseClient'

interface CallEvent {
  callSid: string
  from: string
  to: string
  status: string
  duration?: number
  recordingUrl?: string
  timestamp: string
}

/**
 * Log a call event to a support ticket
 */
export async function logCallToTicket(
  ticketId: string,
  callEvent: CallEvent
): Promise<{ success: boolean; error?: string }> {
  try {
    // Add call as message in conversation
    const { error: messageError } = await adminSupabase
      .from('support_messages')
      .insert({
        ticket_id: ticketId,
        message_text: `Call from ${callEvent.from} to ${callEvent.to}\nDuration: ${callEvent.duration || 0}s\nStatus: ${callEvent.status}${callEvent.recordingUrl ? `\nRecording: ${callEvent.recordingUrl}` : ''}`,
        message_type: 'call',
        sender_email: null,
        sender_name: callEvent.from,
        is_internal: false,
        attachments: callEvent.recordingUrl
          ? [
              {
                type: 'recording',
                url: callEvent.recordingUrl,
                name: `Call Recording - ${callEvent.callSid}`,
              },
            ]
          : [],
      })

    if (messageError) {
      console.error('Error logging call to ticket:', messageError)
      return { success: false, error: messageError.message }
    }

    // Update ticket status to open if it was closed
    await adminSupabase
      .from('support_tickets')
      .update({
        status: 'open',
        updated_at: new Date().toISOString(),
      })
      .eq('ticket_id', ticketId)

    return { success: true }
  } catch (error: any) {
    console.error('Error logging call:', error)
    return { success: false, error: error.message }
  }
}

