import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { startSession } from '@/lib/security/timeTracking/timeTracker'

/**
 * POST /api/v1/time-tracking/session/start
 * Start a new time tracking session
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { ipAddress, userAgent } = body

    const session = await startSession(user.id, {
      ipAddress,
      userAgent
    })

    if (!session) {
      return NextResponse.json({ error: 'Failed to start session' }, { status: 500 })
    }

    return NextResponse.json({ session }, { status: 201 })
  } catch (error: any) {
    console.error('Error starting session:', error)
    return NextResponse.json(
      { error: 'Failed to start session', details: error.message },
      { status: 500 }
    )
  }
}

