/**
 * SendGrid Integration
 * Transactional email service for support ticket notifications
 */

interface SendGridConfig {
  apiKey: string
  fromEmail: string
  fromName?: string
}

interface EmailOptions {
  to: string | string[]
  subject: string
  html?: string
  text?: string
  templateId?: string
  templateData?: Record<string, any>
  attachments?: Array<{
    content: string // base64 encoded
    filename: string
    type?: string
  }>
  replyTo?: string
}

export class SendGridClient {
  private apiKey: string
  private fromEmail: string
  private fromName: string
  private baseUrl = 'https://api.sendgrid.com/v3'

  constructor(config: SendGridConfig) {
    this.apiKey = config.apiKey
    this.fromEmail = config.fromEmail
    this.fromName = config.fromName || 'TrueVow Support'
  }

  /**
   * Send transactional email
   */
  async sendEmail(options: EmailOptions): Promise<{ messageId: string; status: string }> {
    const { to, subject, html, text, templateId, templateData, attachments, replyTo } = options

    const emailData: any = {
      from: {
        email: this.fromEmail,
        name: this.fromName,
      },
      subject,
      personalizations: [
        {
          to: Array.isArray(to) ? to.map(email => ({ email })) : [{ email: to }],
          ...(templateData && { dynamic_template_data: templateData }),
        },
      ],
    }

    // Use template or content
    if (templateId) {
      emailData.template_id = templateId
    } else {
      emailData.content = []
      if (html) {
        emailData.content.push({ type: 'text/html', value: html })
      }
      if (text) {
        emailData.content.push({ type: 'text/plain', value: text })
      }
    }

    if (attachments && attachments.length > 0) {
      emailData.attachments = attachments.map(att => ({
        content: att.content,
        filename: att.filename,
        type: att.type || 'application/octet-stream',
        disposition: 'attachment',
      }))
    }

    if (replyTo) {
      emailData.reply_to = { email: replyTo }
    }

    const response = await fetch(`${this.baseUrl}/mail/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailData),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`SendGrid API error: ${error}`)
    }

    // Extract message ID from headers
    const messageId = response.headers.get('x-message-id') || 'unknown'

    return {
      messageId,
      status: 'sent',
    }
  }

  /**
   * Send support ticket notification
   */
  async sendTicketNotification(
    to: string,
    ticketNumber: string,
    subject: string,
    message: string,
    ticketUrl: string
  ): Promise<{ messageId: string }> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #4F46E5; color: white; padding: 20px; border-radius: 5px 5px 0 0; }
            .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
            .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>New Support Ticket: ${ticketNumber}</h2>
            </div>
            <div class="content">
              <p><strong>Subject:</strong> ${subject}</p>
              <p><strong>Message:</strong></p>
              <p>${message.replace(/\n/g, '<br>')}</p>
              <a href="${ticketUrl}" class="button">View Ticket</a>
            </div>
            <div class="footer">
              <p>This is an automated notification from TrueVow Support</p>
            </div>
          </div>
        </body>
      </html>
    `

    const text = `
New Support Ticket: ${ticketNumber}

Subject: ${subject}

Message:
${message}

View Ticket: ${ticketUrl}
    `

    return await this.sendEmail({
      to,
      subject: `Support Ticket ${ticketNumber}: ${subject}`,
      html,
      text,
    })
  }

  /**
   * Send ticket reply notification
   */
  async sendTicketReplyNotification(
    to: string,
    ticketNumber: string,
    replyMessage: string,
    ticketUrl: string,
    repliedBy: string
  ): Promise<{ messageId: string }> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #10b981; color: white; padding: 20px; border-radius: 5px 5px 0 0; }
            .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
            .button { display: inline-block; padding: 12px 24px; background: #10b981; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>New Reply on Ticket ${ticketNumber}</h2>
            </div>
            <div class="content">
              <p><strong>Replied by:</strong> ${repliedBy}</p>
              <p><strong>Reply:</strong></p>
              <p>${replyMessage.replace(/\n/g, '<br>')}</p>
              <a href="${ticketUrl}" class="button">View Ticket</a>
            </div>
            <div class="footer">
              <p>This is an automated notification from TrueVow Support</p>
            </div>
          </div>
        </body>
      </html>
    `

    return await this.sendEmail({
      to,
      subject: `Re: Ticket ${ticketNumber} - New Reply`,
      html,
      text: `New reply on ticket ${ticketNumber} by ${repliedBy}:\n\n${replyMessage}\n\nView: ${ticketUrl}`,
    })
  }

  /**
   * Send CSAT survey email
   */
  async sendCSATSurvey(
    to: string,
    ticketNumber: string,
    surveyUrl: string
  ): Promise<{ messageId: string }> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #8b5cf6; color: white; padding: 20px; border-radius: 5px 5px 0 0; }
            .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
            .button { display: inline-block; padding: 12px 24px; background: #8b5cf6; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>How was your support experience?</h2>
            </div>
            <div class="content">
              <p>Your ticket ${ticketNumber} has been resolved. We'd love to hear about your experience!</p>
              <a href="${surveyUrl}" class="button">Take Survey</a>
            </div>
          </div>
        </body>
      </html>
    `

    return await this.sendEmail({
      to,
      subject: `Help us improve - Rate your support experience`,
      html,
      text: `Your ticket ${ticketNumber} has been resolved. Please take a moment to rate your experience: ${surveyUrl}`,
    })
  }
}

