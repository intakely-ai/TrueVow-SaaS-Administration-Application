import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getUnifiedTimeSummary, getUnifiedTimeSummaryRange } from '@/lib/security/timeTracking/unifiedTime'

/**
 * GET /api/v1/time-tracking/unified
 * Get unified time summary (all sources combined)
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
      const summary = await getUnifiedTimeSummary(user.id, new Date(date))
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
    const summary = await getUnifiedTimeSummary(user.id)
    if (!summary) {
      return NextResponse.json({ error: 'Summary not found' }, { status: 404 })
    }
    return NextResponse.json({ summary })
  } catch (error: any) {
    console.error('Error getting unified time summary:', error)
    return NextResponse.json(
      { error: 'Failed to get unified time summary', details: error.message },
      { status: 500 }
    )
  }
}

