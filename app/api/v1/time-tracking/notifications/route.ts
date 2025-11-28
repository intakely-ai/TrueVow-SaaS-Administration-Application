import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getUnreadNotifications, markNotificationAsRead } from '@/lib/security/timeTracking/outcomeNotifications'

/**
 * GET /api/v1/time-tracking/notifications
 * Get unread notifications for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const notifications = await getUnreadNotifications(user.id)

    return NextResponse.json({ notifications })
  } catch (error: any) {
    console.error('Error getting notifications:', error)
    return NextResponse.json(
      { error: 'Failed to get notifications', details: error.message },
      { status: 500 }
    )
  }
}

