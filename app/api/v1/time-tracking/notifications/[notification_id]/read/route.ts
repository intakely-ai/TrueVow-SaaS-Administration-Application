import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { markNotificationAsRead } from '@/lib/security/timeTracking/outcomeNotifications'

/**
 * POST /api/v1/time-tracking/notifications/[notification_id]/read
 * Mark notification as read
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { notification_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await markNotificationAsRead(params.notification_id)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error marking notification as read:', error)
    return NextResponse.json(
      { error: 'Failed to mark notification as read', details: error.message },
      { status: 500 }
    )
  }
}

