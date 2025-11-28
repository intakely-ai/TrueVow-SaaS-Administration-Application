import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/timesheet/summary
 * Get timesheet summary/aggregates
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const userId = searchParams.get('user_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!tenantId) {
      return NextResponse.json({ error: 'Missing tenant_id' }, { status: 400 })
    }

    let query = adminSupabase
      .from('system_timesheet_entries')
      .select('duration_minutes, is_billable, billing_rate')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)

    if (userId) {
      query = query.eq('user_id', userId)
    }

    if (startDate) {
      query = query.gte('start_time', startDate)
    }

    if (endDate) {
      query = query.lte('end_time', endDate)
    }

    const { data: entries, error } = await query

    if (error) {
      console.error('Error fetching timesheet summary:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Calculate aggregates
    const totalMinutes = (entries || []).reduce((sum, e) => sum + (e.duration_minutes || 0), 0)
    const billableMinutes = (entries || []).filter(e => e.is_billable).reduce((sum, e) => sum + (e.duration_minutes || 0), 0)
    const nonBillableMinutes = totalMinutes - billableMinutes

    const totalBilling = (entries || [])
      .filter(e => e.is_billable && e.billing_rate)
      .reduce((sum, e) => sum + ((e.duration_minutes || 0) / 60) * (e.billing_rate || 0), 0)

    return NextResponse.json({
      summary: {
        total_entries: entries?.length || 0,
        total_minutes: totalMinutes,
        total_hours: Math.round((totalMinutes / 60) * 100) / 100,
        billable_minutes: billableMinutes,
        billable_hours: Math.round((billableMinutes / 60) * 100) / 100,
        non_billable_minutes: nonBillableMinutes,
        non_billable_hours: Math.round((nonBillableMinutes / 60) * 100) / 100,
        total_billing: Math.round(totalBilling * 100) / 100,
      },
    })
  } catch (error: any) {
    console.error('Error fetching timesheet summary:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

