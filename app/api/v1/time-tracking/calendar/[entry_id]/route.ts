import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { updateCalendarEntryStatus } from '@/lib/security/timeTracking/calendarTracking'

/**
 * PATCH /api/v1/time-tracking/calendar/[entry_id]
 * Update calendar entry status
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { entry_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { status } = body

    if (!status) {
      return NextResponse.json({ error: 'Missing required field: status' }, { status: 400 })
    }

    const entry = await updateCalendarEntryStatus(params.entry_id, status)

    if (!entry) {
      return NextResponse.json({ error: 'Failed to update calendar entry' }, { status: 500 })
    }

    return NextResponse.json({ entry })
  } catch (error: any) {
    console.error('Error updating calendar entry:', error)
    return NextResponse.json(
      { error: 'Failed to update calendar entry', details: error.message },
      { status: 500 }
    )
  }
}

