/**
 * Email Sender Utility
 * Sends emails via SendGrid
 */

import { adminSupabase } from '@/lib/supabaseClient'

interface SendEmailOptions {
  to: string
  subject: string
  text: string
  html?: string
  fromEmail?: string
  fromName?: string
  replyTo?: string
  attachments?: Array<{
    content: string
    filename: string
    type?: string
  }>
}

interface SendGridResponse {
  success: boolean
  messageId?: string
  error?: string
}

/**
 * Get SendGrid API key from database
 */
async function getSendGridApiKey(): Promise<string | null> {
  try {
    const { data: emailConfig, error } = await adminSupabase
      .from('integration_email_providers')
      .select('api_key_encrypted, from_email, from_name')
      .eq('provider_type', 'sendgrid')
      .is('deleted_at', null)
      .single()

    if (error || !emailConfig?.api_key_encrypted) {
      console.error('SendGrid not configured:', error)
      return null
    }

    // Decrypt API key
    const { decrypt, isEncrypted } = await import('@/lib/encryption')
    if (isEncrypted(emailConfig.api_key_encrypted)) {
      return decrypt(emailConfig.api_key_encrypted)
    }
    // Fallback for unencrypted keys (legacy)
    return emailConfig.api_key_encrypted
  } catch (error) {
    console.error('Error fetching SendGrid config:', error)
    return null
  }
}

/**
 * Send email via SendGrid API
 */
export async function sendEmail(options: SendEmailOptions): Promise<SendGridResponse> {
  try {
    const apiKey = await getSendGridApiKey()
    if (!apiKey) {
      return { success: false, error: 'SendGrid API key not configured' }
    }

    // Get default from email/name if not provided
    const { data: emailConfig } = await adminSupabase
      .from('integration_email_providers')
      .select('from_email, from_name')
      .eq('provider_type', 'sendgrid')
      .is('deleted_at', null)
      .single()

    const fromEmail = options.fromEmail || emailConfig?.from_email || 'support@truevow.law'
    const fromName = options.fromName || emailConfig?.from_name || 'TrueVow Support'

    // Prepare SendGrid API request
    const sendGridPayload = {
      personalizations: [
        {
          to: [{ email: options.to }],
          subject: options.subject,
        },
      ],
      from: {
        email: fromEmail,
        name: fromName,
      },
      content: [
        {
          type: 'text/plain',
          value: options.text,
        },
        ...(options.html
          ? [
              {
                type: 'text/html',
                value: options.html,
              },
            ]
          : []),
      ],
      ...(options.replyTo && {
        reply_to: {
          email: options.replyTo,
        },
      }),
      ...(options.attachments && options.attachments.length > 0 && {
        attachments: options.attachments,
      }),
    }

    // Send via SendGrid API
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(sendGridPayload),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('SendGrid API error:', response.status, errorText)
      return {
        success: false,
        error: `SendGrid API error: ${response.status} - ${errorText}`,
      }
    }

    // Extract message ID from response headers
    const messageId = response.headers.get('x-message-id') || undefined

    return {
      success: true,
      messageId,
    }
  } catch (error: any) {
    console.error('Error sending email via SendGrid:', error)
    return {
      success: false,
      error: error.message || 'Failed to send email',
    }
  }
}

/**
 * Send email reply (formatted for support tickets)
 */
export async function sendEmailReply(
  to: string,
  ticketNumber: string,
  message: string,
  isInternal: boolean = false
): Promise<SendGridResponse> {
  if (isInternal) {
    // Don't send internal notes to customers
    return { success: true }
  }

  const subject = `Re: [${ticketNumber}] Support Request`
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #f5f5f5; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0; color: #333;">TrueVow Support</h2>
        <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Ticket: ${ticketNumber}</p>
      </div>
      <div style="background: white; padding: 20px; border-radius: 0 0 8px 8px;">
        <div style="white-space: pre-wrap; color: #333; line-height: 1.6;">${message.replace(/\n/g, '<br>')}</div>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px; margin: 0;">
          Reply to this email to continue the conversation. Your reply will be added to ticket ${ticketNumber}.
        </p>
      </div>
    </div>
  `

  return sendEmail({
    to,
    subject,
    text: message,
    html,
    replyTo: `support+${ticketNumber}@truevow.law`, // Use reply-to for threading
  })
}
