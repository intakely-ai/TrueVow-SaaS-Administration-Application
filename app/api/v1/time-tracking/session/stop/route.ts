import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { endSession } from '@/lib/security/timeTracking/timeTracker'

/**
 * POST /api/v1/time-tracking/session/stop
 * Stop the current time tracking session
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const success = await endSession(user.id)

    if (!success) {
      return NextResponse.json({ error: 'Failed to stop session' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error stopping session:', error)
    return NextResponse.json(
      { error: 'Failed to stop session', details: error.message },
      { status: 500 }
    )
  }
}

