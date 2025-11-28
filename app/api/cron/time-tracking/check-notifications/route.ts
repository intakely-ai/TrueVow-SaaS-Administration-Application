import { NextRequest, NextResponse } from 'next/server'
import { checkAndSendOutcomeNotifications } from '@/lib/security/timeTracking/outcomeNotifications'

/**
 * POST /api/cron/time-tracking/check-notifications
 * Cron job to check and send outcome notifications
 * Should run every hour
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret if needed
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await checkAndSendOutcomeNotifications()

    return NextResponse.json({ success: true, message: 'Notifications checked and sent' })
  } catch (error: any) {
    console.error('Error checking notifications:', error)
    return NextResponse.json(
      { error: 'Failed to check notifications', details: error.message },
      { status: 500 }
    )
  }
}

