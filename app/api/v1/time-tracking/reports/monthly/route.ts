import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getMonthlyTimesheet } from '@/lib/security/timeTracking/timesheet'

/**
 * GET /api/v1/time-tracking/reports/monthly
 * Get monthly time tracking report
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const month = searchParams.get('month') // Format: YYYY-MM
    const year = searchParams.get('year')

    if (!month && !year) {
      // Default to current month
      const today = new Date()
      const summary = await getMonthlyTimesheet(user.id, today.getMonth() + 1, today.getFullYear())
      if (!summary) {
        return NextResponse.json({ error: 'Summary not found' }, { status: 404 })
      }
      return NextResponse.json({ summary })
    }

    if (month) {
      const [yearStr, monthStr] = month.split('-')
      const summary = await getMonthlyTimesheet(user.id, parseInt(monthStr), parseInt(yearStr))
      if (!summary) {
        return NextResponse.json({ error: 'Summary not found' }, { status: 404 })
      }
      return NextResponse.json({ summary })
    }

    if (year) {
      const today = new Date()
      const summary = await getMonthlyTimesheet(user.id, today.getMonth() + 1, parseInt(year))
      if (!summary) {
        return NextResponse.json({ error: 'Summary not found' }, { status: 404 })
      }
      return NextResponse.json({ summary })
    }

    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
  } catch (error: any) {
    console.error('Error getting monthly report:', error)
    return NextResponse.json(
      { error: 'Failed to get monthly report', details: error.message },
      { status: 500 }
    )
  }
}

