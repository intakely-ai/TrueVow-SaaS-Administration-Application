import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getWeeklyTimesheet } from '@/lib/security/timeTracking/timesheet'

/**
 * GET /api/v1/time-tracking/reports/weekly
 * Get weekly time tracking report
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const weekStart = searchParams.get('week_start')

    if (!weekStart) {
      // Default to current week
      const today = new Date()
      const dayOfWeek = today.getDay()
      const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1) // Monday
      const monday = new Date(today.setDate(diff))
      monday.setHours(0, 0, 0, 0)
      
      const summary = await getWeeklyTimesheet(user.id, monday)
      if (!summary) {
        return NextResponse.json({ error: 'Summary not found' }, { status: 404 })
      }
      return NextResponse.json({ summary })
    }

    const summary = await getWeeklyTimesheet(user.id, new Date(weekStart))
    if (!summary) {
      return NextResponse.json({ error: 'Summary not found' }, { status: 404 })
    }
    return NextResponse.json({ summary })
  } catch (error: any) {
    console.error('Error getting weekly report:', error)
    return NextResponse.json(
      { error: 'Failed to get weekly report', details: error.message },
      { status: 500 }
    )
  }
}

