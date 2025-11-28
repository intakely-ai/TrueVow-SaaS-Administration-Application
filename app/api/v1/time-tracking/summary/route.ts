import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getDailyTimeSummary } from '@/lib/security/timeTracking/timeTracker'
import { getUnifiedTimeSummary, getUnifiedTimeSummaryRange } from '@/lib/security/timeTracking/unifiedTime'

/**
 * GET /api/v1/time-tracking/summary
 * Get time tracking summary for current user
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const date = searchParams.get('date')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    // Single date
    if (date) {
      const summary = await getDailyTimeSummary(user.id, new Date(date))
      if (!summary) {
        return NextResponse.json({ error: 'Summary not found' }, { status: 404 })
      }
      return NextResponse.json({ summary })
    }

    // Date range
    if (startDate && endDate) {
      const summaries = await getUnifiedTimeSummaryRange(
        user.id,
        new Date(startDate),
        new Date(endDate)
      )
      return NextResponse.json({ summaries })
    }

    // Default: today
    const summary = await getDailyTimeSummary(user.id)
    if (!summary) {
      return NextResponse.json({ error: 'Summary not found' }, { status: 404 })
    }
    return NextResponse.json({ summary })
  } catch (error: any) {
    console.error('Error getting time tracking summary:', error)
    return NextResponse.json(
      { error: 'Failed to get time tracking summary', details: error.message },
      { status: 500 }
    )
  }
}

