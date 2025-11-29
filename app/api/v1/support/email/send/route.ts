import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { SendGridClient } from '@/lib/integrations/email/sendgrid'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/email/send
 * Send transactional email via SendGrid
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasReplyPermission = await hasPermission(user.id, Permissions.REPLY_TO_TICKETS)
    if (!hasReplyPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to send emails' }, { status: 403 })
    }

    const apiKey = process.env.SENDGRID_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'SendGrid API key not configured' }, { status: 500 })
    }

    const body = await request.json()
    const { to, subject, html, text, templateId, templateData, attachments } = body

    if (!to || !subject) {
      return NextResponse.json({ error: 'Missing required fields: to, subject' }, { status: 400 })
    }

    const client = new SendGridClient({
      apiKey,
      fromEmail: process.env.SENDGRID_FROM_EMAIL || 'support@truevow.law',
      fromName: process.env.SENDGRID_FROM_NAME || 'TrueVow Support',
    })

    const result = await client.sendEmail({
      to,
      subject,
      html,
      text,
      templateId,
      templateData,
      attachments,
    })

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
      status: result.status,
    })
  } catch (error: any) {
    logger.error('Error sending email:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
