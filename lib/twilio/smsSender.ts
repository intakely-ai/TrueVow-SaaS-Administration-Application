/**
 * Twilio SMS Sender Utility
 * Sends SMS messages via Twilio API
 */

interface SendSMSOptions {
  to: string
  message: string
  from?: string
}

interface SendSMSResponse {
  success: boolean
  messageSid?: string
  error?: string
}

/**
 * Get Twilio configuration from database
 */
async function getTwilioConfig() {
  const { adminSupabase } = await import('@/lib/supabaseClient')
  
  const { data: twilioConfig, error } = await adminSupabase
    .from('integration_twilio_config')
    .select('account_sid, auth_token_encrypted, phone_number')
    .is('deleted_at', null)
    .single()

  if (error || !twilioConfig) {
    return null
  }

  // Decrypt auth token
  const { decrypt, isEncrypted } = await import('@/lib/encryption')
  let authToken = twilioConfig.auth_token_encrypted
  if (isEncrypted(authToken)) {
    authToken = decrypt(authToken)
  }
  
  return {
    accountSid: twilioConfig.account_sid,
    authToken,
    phoneNumber: twilioConfig.phone_number,
  }
}

/**
 * Send SMS via Twilio
 */
export async function sendSMS(options: SendSMSOptions): Promise<SendSMSResponse> {
  try {
    const config = await getTwilioConfig()
    if (!config) {
      return { success: false, error: 'Twilio not configured' }
    }

    const from = options.from || config.phoneNumber
    if (!from) {
      return { success: false, error: 'No Twilio phone number configured' }
    }

    // Twilio API endpoint
    const url = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`

    const formData = new URLSearchParams()
    formData.append('From', from)
    formData.append('To', options.to)
    formData.append('Body', options.message)

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Twilio API error:', response.status, errorText)
      return {
        success: false,
        error: `Twilio API error: ${response.status} - ${errorText}`,
      }
    }

    const data = await response.json()
    return {
      success: true,
      messageSid: data.sid,
    }
  } catch (error: any) {
    console.error('Error sending SMS via Twilio:', error)
    return {
      success: false,
      error: error.message || 'Failed to send SMS',
    }
  }
}

/**
 * Send SMS reply for support ticket
 */
export async function sendSMSReply(
  phoneNumber: string,
  ticketNumber: string,
  message: string
): Promise<SendSMSResponse> {
  // Format message with ticket number
  const formattedMessage = `[${ticketNumber}] ${message}\n\nReply to this message to continue the conversation.`

  return sendSMS({
    to: phoneNumber,
    message: formattedMessage,
  })
}
