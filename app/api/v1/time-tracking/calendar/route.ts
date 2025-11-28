import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { createCalendarEntry, getCalendarEntries } from '@/lib/security/timeTracking/calendarTracking'

/**
 * GET /api/v1/time-tracking/calendar
 * Get calendar entries for a date range
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing required query params: start_date, end_date' },
        { status: 400 }
      )
    }

    const entries = await getCalendarEntries(
      user.id,
      new Date(startDate),
      new Date(endDate)
    )

    return NextResponse.json({ entries })
  } catch (error: any) {
    console.error('Error getting calendar entries:', error)
    return NextResponse.json(
      { error: 'Failed to get calendar entries', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/time-tracking/calendar
 * Create a new calendar time entry
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      eventTitle,
      eventDescription,
      eventType,
      startTime,
      endTime,
      relatedOutcomeId,
      relatedTenantId,
      relatedContactId,
      relatedLeadId,
      calendarEventId,
      calendarProvider,
      notes
    } = body

    if (!eventTitle || !eventType || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Missing required fields: eventTitle, eventType, startTime, endTime' },
        { status: 400 }
      )
    }

    const entry = await createCalendarEntry(user.id, {
      eventTitle,
      eventDescription,
      eventType,
      startTime,
      endTime,
      relatedOutcomeId,
      relatedTenantId,
      relatedContactId,
      relatedLeadId,
      calendarEventId,
      calendarProvider,
      notes
    })

    if (!entry) {
      return NextResponse.json({ error: 'Failed to create calendar entry' }, { status: 500 })
    }

    return NextResponse.json({ entry }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating calendar entry:', error)
    return NextResponse.json(
      { error: 'Failed to create calendar entry', details: error.message },
      { status: 500 }
    )
  }
}

