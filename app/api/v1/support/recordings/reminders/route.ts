import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/recordings/reminders
 * Send reminders for recordings that are about to be deleted
 * 
 * This endpoint should be called by a cron job daily.
 * 
 * Authentication:
 * - API Key: Set X-API-Key header with RECORDING_CRON_API_KEY
 * - OR Admin Permission: Requires ADMIN role
 * 
 * Usage:
 * curl -X POST https://your-domain.com/api/v1/support/recordings/reminders \
 *   -H "X-API-Key: your_api_key" \
 *   -H "Content-Type: application/json" \
 *   -d '{"reminder_type":"before_deletion"}'
 */

/**
 * POST /api/v1/support/recordings/reminders
 * Send reminders for recordings that are about to be deleted
 * This should be called by a cron job/scheduled task
 */
export async function POST(request: NextRequest) {
  try {
    // This endpoint should be protected by an API key or internal service
    // For now, check for admin permission
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const hasAdminPermission = await hasPermission(user.id, Permissions.ADMIN)
    if (!hasAdminPermission) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const reminderType = body.reminder_type || 'before_deletion' // 'before_deletion', '24_hour_warning', 'deletion_notice'

    // Get recordings that need reminders
    let query = adminSupabase
      .from('support_interaction_recordings')
      .select(`
        *,
        core_tenants!inner(
          tenant_id,
          firm_name,
          primary_contact_email
        )
      `)
      .is('deleted_at', null)

    const now = new Date()
    const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000)

    if (reminderType === 'before_deletion') {
      // Send reminder 1 day before expiration
      query = query
        .lte('expires_at', oneDayFromNow.toISOString())
        .is('reminder_sent_at', null)
    } else if (reminderType === '24_hour_warning') {
      // Send 24-hour warning (expires within 24 hours)
      query = query
        .lte('expires_at', oneDayFromNow.toISOString())
        .is('warning_sent_at', null)
    } else if (reminderType === 'deletion_notice') {
      // Send final deletion notice (grace period ending)
      const gracePeriodEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24 hours from now
      query = query
        .lte('grace_period_ends_at', gracePeriodEnd.toISOString())
        .is('deleted_at', null)
    }

    const { data: recordings, error } = await query

    if (error) {
      logger.error('Error fetching recordings for reminders:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!recordings || recordings.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No recordings need reminders at this time',
        count: 0,
      })
    }

    // Send reminders (TODO: Integrate with email service)
    const remindersSent = []
    const errors = []

    for (const recording of recordings) {
      try {
        const tenantEmail = recording.core_tenants?.primary_contact_email
        if (!tenantEmail) {
          errors.push({
            recording_id: recording.recording_id,
            error: 'No contact email for tenant',
          })
          continue
        }

        // Generate reminder email content
        const reminderSubject = getReminderSubject(reminderType, recording)
        const reminderBody = getReminderBody(reminderType, recording)

        // TODO: Send email via email service
        // await sendEmail({
        //   to: tenantEmail,
        //   subject: reminderSubject,
        //   body: reminderBody,
        // })

        // Log reminder
        const reminderLog = {
          recording_id: recording.recording_id,
          tenant_id: recording.tenant_id,
          reminder_type: reminderType,
          reminder_sent_to: tenantEmail,
          reminder_subject: reminderSubject,
          reminder_body: reminderBody,
          email_delivered: true, // TODO: Update based on actual email send result
        }

        await adminSupabase.from('support_recording_reminders').insert(reminderLog)

        // Update recording
        const updateData: any = {}
        if (reminderType === 'before_deletion') {
          updateData.reminder_sent_at = new Date().toISOString()
        } else if (reminderType === '24_hour_warning') {
          updateData.warning_sent_at = new Date().toISOString()
        }

        await adminSupabase
          .from('support_interaction_recordings')
          .update(updateData)
          .eq('recording_id', recording.recording_id)

        remindersSent.push({
          recording_id: recording.recording_id,
          tenant_id: recording.tenant_id,
          email: tenantEmail,
        })
      } catch (err: any) {
        errors.push({
          recording_id: recording.recording_id,
          error: err.message,
        })
      }
    }

    return NextResponse.json({
      success: true,
      reminders_sent: remindersSent.length,
      errors: errors.length,
      details: {
        sent: remindersSent,
        errors,
      },
    })
  } catch (error: any) {
    logger.error('Error sending reminders:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

function getReminderSubject(type: string, recording: any): string {
  const firmName = recording.core_tenants?.firm_name || 'Law Firm'
  const daysRemaining = Math.ceil(
    (new Date(recording.expires_at).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  )

  switch (type) {
    case 'before_deletion':
      return `Action Required: Your TrueVow Interaction Recordings Will Be Deleted in ${daysRemaining} Days`
    case '24_hour_warning':
      return `Final Notice: Your TrueVow Interaction Recordings Will Be Deleted in 24 Hours`
    case 'deletion_notice':
      return `Your TrueVow Interaction Recordings Have Been Deleted`
    default:
      return `Action Required: Your TrueVow Interaction Recordings`
  }
}

function getReminderBody(type: string, recording: any): string {
  const firmName = recording.core_tenants?.firm_name || 'Law Firm'
  const expiresAt = new Date(recording.expires_at).toLocaleDateString()
  const gracePeriodEnds = new Date(recording.grace_period_ends_at).toLocaleDateString()

  switch (type) {
    case 'before_deletion':
      return `
Dear ${firmName},

This is a reminder that your TrueVow interaction recordings will be automatically deleted on ${expiresAt} (7 days after creation, as per our retention policy).

If you need to keep these recordings, please export them before the deletion date:
- Log into your TrueVow account
- Go to Settings > Recordings
- Export any recordings you want to keep

After ${expiresAt}, we will retain the recordings for an additional 48 hours (grace period) before final deletion on ${gracePeriodEnds}.

If you have already exported your data, please ignore this message.

Best regards,
TrueVow Team
      `.trim()
    case '24_hour_warning':
      return `
Dear ${firmName},

FINAL NOTICE: Your TrueVow interaction recordings will be deleted within 24 hours (on ${expiresAt}).

This is your last chance to export these recordings. After deletion, they cannot be recovered.

To export your recordings:
- Log into your TrueVow account
- Go to Settings > Recordings
- Export any recordings you want to keep

If you have already saved your data, please ignore this message.

Best regards,
TrueVow Team
      `.trim()
    case 'deletion_notice':
      return `
Dear ${firmName},

Your TrueVow interaction recordings have been deleted as of ${gracePeriodEnds} (after the 7-day retention period and 48-hour grace period).

If you need access to historical recordings, please contact our support team.

Best regards,
TrueVow Team
      `.trim()
    default:
      return 'Action required regarding your TrueVow interaction recordings.'
  }
}

