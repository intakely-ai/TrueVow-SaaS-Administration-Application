import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/time-tracking/session/current
 * Get current active session
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: session, error } = await adminSupabase
      .from('system_time_tracking_sessions')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('login_at', { ascending: false })
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      return NextResponse.json({ error: 'Failed to get session' }, { status: 500 })
    }

    if (!session) {
      return NextResponse.json({ session: null })
    }

    return NextResponse.json({ session })
  } catch (error: any) {
    console.error('Error getting current session:', error)
    return NextResponse.json(
      { error: 'Failed to get session', details: error.message },
      { status: 500 }
    )
  }
}

