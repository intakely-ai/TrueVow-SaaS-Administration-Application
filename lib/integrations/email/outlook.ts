/**
 * Microsoft Outlook / Microsoft Graph API Integration
 * For email-to-ticket conversion and email parsing
 */

interface OutlookConfig {
  accessToken: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
}

interface OutlookMessage {
  id: string
  conversationId: string
  subject: string
  body: {
    contentType: string
    content: string
  }
  from: {
    emailAddress: {
      name: string
      address: string
    }
  }
  toRecipients: Array<{
    emailAddress: {
      name: string
      address: string
    }
  }>
  receivedDateTime: string
  internetMessageHeaders?: Array<{
    name: string
    value: string
  }>
}

export class OutlookClient {
  private accessToken: string
  private refreshToken?: string
  private clientId?: string
  private clientSecret?: string
  private baseUrl = 'https://graph.microsoft.com/v1.0'

  constructor(config: OutlookConfig) {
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
      return
    }

    // In production, implement token refresh logic
    // For now, assume token is valid
  }

  /**
   * Get email message by ID
   */
  async getMessage(messageId: string): Promise<OutlookMessage> {
    await this.refreshAccessTokenIfNeeded()

    const response = await fetch(`${this.baseUrl}/me/messages/${messageId}`, {
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Microsoft Graph API error: ${error}`)
    }

    return await response.json()
  }

  /**
   * List messages matching filter
   */
  async listMessages(filter?: string, top: number = 10): Promise<OutlookMessage[]> {
    await this.refreshAccessTokenIfNeeded()

    let url = `${this.baseUrl}/me/messages?$top=${top}`
    if (filter) {
      url += `&$filter=${encodeURIComponent(filter)}`
    }

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Microsoft Graph API error: ${error}`)
    }

    const data = await response.json()
    return data.value || []
  }

  /**
   * Parse email headers
   */
  parseHeaders(message: OutlookMessage): {
    from: string
    to: string
    subject: string
    date: string
    replyTo?: string
    inReplyTo?: string
    references?: string
  } {
    const headers: Record<string, string> = {}
    if (message.internetMessageHeaders) {
      message.internetMessageHeaders.forEach(header => {
        headers[header.name.toLowerCase()] = header.value
      })
    }

    return {
      from: message.from?.emailAddress?.address || '',
      to: message.toRecipients?.map(r => r.emailAddress.address).join(', ') || '',
      subject: message.subject || '',
      date: message.receivedDateTime || '',
      replyTo: headers['reply-to'],
      inReplyTo: headers['in-reply-to'],
      references: headers.references,
    }
  }

  /**
   * Extract email body text
   */
  extractBodyText(message: OutlookMessage): string {
    if (message.body?.contentType === 'text/plain') {
      return message.body.content
    }
    if (message.body?.contentType === 'html') {
      // Strip HTML tags for plain text
      return message.body.content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
    }
    return message.body?.content || ''
  }

  /**
   * Convert Outlook message to support ticket format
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
      subject: message.subject,
      from: headers.from,
      body,
      date: message.receivedDateTime,
      threadId: message.conversationId,
      inReplyTo: headers.inReplyTo,
      references: headers.references,
    }
  }

  /**
   * Send email reply
   */
  async sendReply(
    conversationId: string,
    to: string,
    subject: string,
    body: string,
    inReplyTo?: string
  ): Promise<{ messageId: string }> {
    await this.refreshAccessTokenIfNeeded()

    const replyMessage = {
      message: {
        toRecipients: [{ emailAddress: { address: to } }],
        subject: subject.startsWith('Re:') ? subject : `Re: ${subject}`,
        body: {
          contentType: 'html',
          content: body,
        },
        ...(inReplyTo && {
          internetMessageHeaders: [
            { name: 'In-Reply-To', value: inReplyTo },
            { name: 'References', value: inReplyTo },
          ],
        }),
      },
    }

    const response = await fetch(`${this.baseUrl}/me/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(replyMessage),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Microsoft Graph API error: ${error}`)
    }

    const data = await response.json()
    return { messageId: data.id }
  }
}

