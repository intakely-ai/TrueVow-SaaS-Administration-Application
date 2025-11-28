import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { createSelfReportedTime, getSelfReportedTime } from '@/lib/security/timeTracking/selfReported'

/**
 * GET /api/v1/time-tracking/self-reported
 * Get self-reported time entries for a date range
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
    const status = searchParams.get('status') as 'pending' | 'approved' | 'rejected' | undefined

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing required query params: start_date, end_date' },
        { status: 400 }
      )
    }

    const entries = await getSelfReportedTime(
      user.id,
      new Date(startDate),
      new Date(endDate),
      status
    )

    return NextResponse.json({ entries })
  } catch (error: any) {
    console.error('Error getting self-reported time:', error)
    return NextResponse.json(
      { error: 'Failed to get self-reported time', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/time-tracking/self-reported
 * Create a new self-reported time entry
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
      entryDate,
      startTime,
      endTime,
      durationMinutes,
      activityType,
      activityDescription,
      relatedOutcomeId,
      relatedTenantId,
      relatedProjectId,
      isBillable,
      billableRate,
      notes
    } = body

    if (!entryDate || !startTime || !endTime || !durationMinutes || !activityType || !activityDescription) {
      return NextResponse.json(
        { error: 'Missing required fields: entryDate, startTime, endTime, durationMinutes, activityType, activityDescription' },
        { status: 400 }
      )
    }

    const entry = await createSelfReportedTime(user.id, {
      entryDate,
      startTime,
      endTime,
      durationMinutes,
      activityType,
      activityDescription,
      relatedOutcomeId,
      relatedTenantId,
      relatedProjectId,
      isBillable,
      billableRate,
      notes
    })

    if (!entry) {
      return NextResponse.json({ error: 'Failed to create self-reported time entry' }, { status: 500 })
    }

    return NextResponse.json({ entry }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating self-reported time entry:', error)
    return NextResponse.json(
      { error: 'Failed to create self-reported time entry', details: error.message },
      { status: 500 }
    )
  }
}

