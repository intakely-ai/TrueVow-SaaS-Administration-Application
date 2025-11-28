import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/time-tracking/reports/daily
 * Get daily time tracking report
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

    // Get daily summaries
    const { data: summaries, error } = await adminSupabase
      .from('system_unified_time_summary')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })

    if (error) {
      return NextResponse.json({ error: 'Failed to get daily report' }, { status: 500 })
    }

    // Calculate totals
    const totals = summaries?.reduce((acc, summary) => {
      acc.activityTime += summary.activity_time_minutes || 0
      acc.calendarTime += summary.calendar_time_minutes || 0
      acc.selfReportedTime += summary.self_reported_time_minutes || 0
      acc.totalTime += summary.total_time_minutes || 0
      acc.outcomesCompleted += summary.outcomes_completed || 0
      return acc
    }, {
      activityTime: 0,
      calendarTime: 0,
      selfReportedTime: 0,
      totalTime: 0,
      outcomesCompleted: 0
    }) || {
      activityTime: 0,
      calendarTime: 0,
      selfReportedTime: 0,
      totalTime: 0,
      outcomesCompleted: 0
    }

    return NextResponse.json({
      summaries: summaries || [],
      totals: {
        activityTimeHours: totals.activityTime / 60,
        calendarTimeHours: totals.calendarTime / 60,
        selfReportedTimeHours: totals.selfReportedTime / 60,
        totalTimeHours: totals.totalTime / 60,
        outcomesCompleted: totals.outcomesCompleted
      }
    })
  } catch (error: any) {
    console.error('Error getting daily report:', error)
    return NextResponse.json(
      { error: 'Failed to get daily report', details: error.message },
      { status: 500 }
    )
  }
}

