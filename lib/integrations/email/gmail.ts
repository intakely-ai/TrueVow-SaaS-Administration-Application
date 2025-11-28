/**
 * Gmail API Integration
 * For email-to-ticket conversion and email parsing
 */

interface GmailConfig {
  accessToken: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
}

interface GmailMessage {
  id: string
  threadId: string
  snippet: string
  payload: {
    headers: Array<{ name: string; value: string }>
    parts?: Array<{
      mimeType: string
      body: { data?: string }
      parts?: Array<{ mimeType: string; body: { data?: string } }>
    }>
    body?: { data?: string }
  }
}

export class GmailClient {
  private accessToken: string
  private refreshToken?: string
  private clientId?: string
  private clientSecret?: string
  private baseUrl = 'https://gmail.googleapis.com/gmail/v1'

  constructor(config: GmailConfig) {
    this.accessToken = config.accessToken
    this.refreshToken = config.refreshToken
    this.clientId = config.clientId
    this.clientSecret = config.clientSecret
  }

  /**
   * Refresh access token if needed
   */
  private async refreshAccessTokenIfNeeded(): Promise<void> {
    if (!this.refreshToken || !this.clientId || !this.clientSecret) {
      return // Can't refresh without credentials
    }

    // In production, implement token refresh logic
    // For now, assume token is valid
  }

  /**
   * Get email message by ID
   */
  async getMessage(messageId: string): Promise<GmailMessage> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(`${this.baseUrl}/users/me/messages/${messageId}`, {
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Gmail API error: ${error}`)
    }

    return await response.json()
  }

  /**
   * List messages matching query
   */
  async listMessages(query: string, maxResults: number = 10): Promise<Array<{ id: string; threadId: string }>> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(
      `${this.baseUrl}/users/me/messages?q=${encodeURIComponent(query)}&maxResults=${maxResults}`,
      {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      }
    )

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Gmail API error: ${error}`)
    }

    const data = await response.json()
    return data.messages || []
  }

  /**
   * Parse email headers
   */
  parseHeaders(message: GmailMessage): {
    from: string
    to: string
    subject: string
    date: string
    replyTo?: string
    inReplyTo?: string
    references?: string
  } {
    const headers: Record<string, string> = {}
    message.payload.headers.forEach(header => {
      headers[header.name.toLowerCase()] = header.value
    })

    return {
      from: headers.from || '',
      to: headers.to || '',
      subject: headers.subject || '',
      date: headers.date || '',
      replyTo: headers['reply-to'],
      inReplyTo: headers['in-reply-to'],
      references: headers.references,
    }
  }

  /**
   * Extract email body text
   */
  extractBodyText(message: GmailMessage): string {
    const extractFromPart = (part: any): string => {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return Buffer.from(part.body.data, 'base64').toString('utf-8')
      }
      if (part.mimeType === 'text/html' && part.body?.data) {
        // Strip HTML tags for plain text
        const html = Buffer.from(part.body.data, 'base64').toString('utf-8')
        return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
      }
      if (part.parts) {
        return part.parts.map(extractFromPart).join('\n')
      }
      return ''
    }

    if (message.payload.body?.data) {
      return Buffer.from(message.payload.body.data, 'base64').toString('utf-8')
    }

    if (message.payload.parts) {
      return message.payload.parts.map(extractFromPart).join('\n')
    }

    return ''
  }

  /**
   * Convert Gmail message to support ticket format
   */
  async convertEmailToTicket(messageId: string): Promise<{
    subject: string
    from: string
    body: string
    date: string
    threadId: string
    inReplyTo?: string
    references?: string
  }> {
    const message = await this.getMessage(messageId)
    const headers = this.parseHeaders(message)
    const body = this.extractBodyText(message)

    return {
      subject: headers.subject,
      from: headers.from,
      body,
      date: headers.date,
      threadId: message.threadId,
      inReplyTo: headers.inReplyTo,
      references: headers.references,
    }
  }

  /**
   * Send email reply
   */
  async sendReply(
    threadId: string,
    to: string,
    subject: string,
    body: string,
    inReplyTo?: string
  ): Promise<{ messageId: string }> {
    await this.refreshAccessTokenIfNeeded()

    // Construct email in RFC 2822 format
    const email = [
      `To: ${to}`,
      `Subject: ${subject}`,
      ...(inReplyTo ? [`In-Reply-To: ${inReplyTo}`, `References: ${inReplyTo}`] : []),
      `Content-Type: text/html; charset=utf-8`,
      '',
      body,
    ].join('\n')

    const encodedEmail = Buffer.from(email).toString('base64url')

    const response = await fetch(`${this.baseUrl}/users/me/messages/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        threadId,
        raw: encodedEmail,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Gmail API error: ${error}`)
    }

    const data = await response.json()
    return { messageId: data.id }
  }
}

