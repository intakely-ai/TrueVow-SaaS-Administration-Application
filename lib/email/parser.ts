/**
 * Email Parser Utility
 * Parses incoming emails from webhooks
 */

export interface ParsedEmail {
  from: string
  to: string
  subject: string
  text: string
  html?: string
  attachments?: any[]
  headers: Record<string, string>
  replyTo?: string
}

export function parseEmail(body: any): ParsedEmail {
  return {
    from: body.from || body.sender || '',
    to: body.to || body.recipient || '',
    subject: body.subject || '',
    text: body.text || body.body || body['text-plain'] || '',
    html: body.html || body['text-html'] || '',
    attachments: body.attachments || [],
    headers: body.headers || {},
    replyTo: body.reply_to || body.replyTo,
  }
}

export function extractTicketNumber(subject: string, headers: any): string | null {
  // Look for ticket number in subject: "Re: [SUP-2025-001] Your subject"
  const match = subject.match(/\[(SUP-\d{4}-\d{3})\]/i)
  return match ? match[1].toUpperCase() : null
}

export function extractName(email: string, headers: any): string {
  // Extract name from "John Doe <john@example.com>" or headers
  const fromHeader = headers?.['from'] || headers?.['From'] || email
  const match = fromHeader.match(/^(.+?)\s*<.+>$/)
  return match ? match[1].trim().replace(/"/g, '') : email.split('@')[0]
}

export function extractTenantId(email: string): string | null {
  // Extract from support+tenant-123@truevow.law
  const match = email.match(/\+([^@]+)@/)
  return match ? match[1] : null
}

