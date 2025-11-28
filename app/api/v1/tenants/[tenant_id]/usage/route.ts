import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/tenants/[tenant_id]/usage
 * Get current month usage metrics for a tenant
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get current month start
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthStartStr = monthStart.toISOString().split('T')[0]

    // Aggregate usage metrics for current month
    // Note: usage_metrics uses metric_type and metric_value structure
    const { data: metrics, error } = await adminSupabase
      .from('usage_metrics')
      .select('metric_type, metric_value')
      .eq('tenant_id', params.tenant_id)
      .gte('metric_date', monthStartStr)
      .is('deleted_at', null)

    if (error) {
      console.error('Error fetching usage metrics:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Sum up metrics by type for the month
    const usageByType: Record<string, number> = {}
    metrics?.forEach((m: any) => {
      const type = m.metric_type
      usageByType[type] = (usageByType[type] || 0) + parseFloat(String(m.metric_value || 0))
    })

    // Map metric types to display fields
    const usage = {
      calls_handled: usageByType['calls_intake'] || 0,
      bookings_created: usageByType['bookings_created'] || 0,
      leads_qualified: usageByType['leads_qualified'] || 0,
      storage_used_gb: usageByType['storage_gb'] || 0,
      api_requests: usageByType['api_requests'] || 0,
    }

    return NextResponse.json({ usage })
  } catch (error: any) {
    console.error('Error fetching usage:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

