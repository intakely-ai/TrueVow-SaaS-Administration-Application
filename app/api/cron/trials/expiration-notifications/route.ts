import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/cron/trials/expiration-notifications
 * 
 * Scheduled job to send trial expiration notifications
 * This endpoint should be called by a cron job (e.g., Vercel Cron, external scheduler)
 * 
 * Runs daily to:
 * 1. Find trials expiring in 7, 3, or 1 days
 * 2. Check if notification already sent for that day
 * 3. Send email notification to tenant
 * 4. Log notification in system_notifications
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret (if using Vercel Cron or similar)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const today = new Date()
    const notificationsSent: string[] = []
    const errors: string[] = []

    // Calculate dates for 7, 3, and 1 days from now
    const days7 = new Date(today)
    days7.setDate(days7.getDate() + 7)
    const days7Str = days7.toISOString().split('T')[0]

    const days3 = new Date(today)
    days3.setDate(days3.getDate() + 3)
    const days3Str = days3.toISOString().split('T')[0]

    const days1 = new Date(today)
    days1.setDate(days1.getDate() + 1)
    const days1Str = days1.toISOString().split('T')[0]

    // Find trials expiring in 7, 3, or 1 days
    const { data: expiringTrials, error: trialsError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name, primary_contact_email, trial_end_date')
      .eq('account_status', 'trial')
      .in('trial_end_date', [days7Str, days3Str, days1Str])
      .is('deleted_at', null)

    if (trialsError) {
      logger.error('Error fetching expiring trials:', trialsError)
      return NextResponse.json({ error: trialsError.message }, { status: 500 })
    }

    if (!expiringTrials || expiringTrials.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No trials expiring in 7/3/1 days',
        notifications_sent: 0,
      })
    }

    // Process each expiring trial
    for (const trial of expiringTrials) {
      try {
        if (!trial.trial_end_date) continue

        const trialEndDate = new Date(trial.trial_end_date)
        const daysRemaining = Math.ceil((trialEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

        // Determine which notification to send
        let notificationDay: number | null = null
        if (daysRemaining === 7) notificationDay = 7
        else if (daysRemaining === 3) notificationDay = 3
        else if (daysRemaining === 1) notificationDay = 1
        else continue // Skip if not exactly 7, 3, or 1 days

        // Check if notification already sent for this day
        const { data: existingNotifications } = await adminSupabase
          .from('system_notifications')
          .select('notification_id')
          .eq('target_type', 'tenant')
          .eq('target_id', trial.tenant_id)
          .eq('notification_type', 'trial_expiring')
          .like('message', `%${daysRemaining} day%`)
          .gte('created_at', today.toISOString().split('T')[0])
          .limit(1)

        if (existingNotifications && existingNotifications.length > 0) {
          // Notification already sent today, skip
          continue
        }

        // Get notification recipients from tenant_notifications
        const { data: notificationSettings } = await adminSupabase
          .from('tenant_notifications')
          .select('trial_expiring_emails')
          .eq('tenant_id', trial.tenant_id)
          .is('deleted_at', null)
          .single()

        const recipients = notificationSettings?.trial_expiring_emails || [trial.primary_contact_email]

        // Send notification to each recipient
        for (const email of recipients) {
          if (!email) continue

          const subject = `Trial Expiring in ${daysRemaining} Day${daysRemaining !== 1 ? 's' : ''} - ${trial.firm_name}`
          const message = `Your TrueVow trial expires in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} (${trial.trial_end_date}). To continue using TrueVow, please upgrade to a paid plan.`

          await adminSupabase.from('system_notifications').insert({
            target_type: 'tenant',
            target_id: trial.tenant_id,
            target_email: email,
            notification_type: 'trial_expiring',
            subject,
            message,
            delivery_method: 'email',
            priority: daysRemaining === 1 ? 'urgent' : daysRemaining === 3 ? 'high' : 'normal',
            metadata: { days_remaining: daysRemaining, trial_end_date: trial.trial_end_date },
          } as any)
        }

        notificationsSent.push(trial.tenant_id)
      } catch (error: any) {
        logger.error(`Error processing trial ${trial.tenant_id}:`, { error })
        errors.push(`Trial ${trial.tenant_id}: ${error.message}`)
      }
    }

    return NextResponse.json({
      success: true,
      notifications_sent: notificationsSent.length,
      tenant_ids: notificationsSent,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error: any) {
    logger.error('Error in trial expiration notification job:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

