import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/security/stats
 * Get security statistics
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const { data: adminUser } = await supabase
      .from('system_admin_users')
      .select('role')
      .eq('admin_id', user.id)
      .single()

    if (!adminUser || !['admin', 'manager'].includes(adminUser.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    const hours = parseInt(searchParams.get('hours') || '24')

    const since = new Date(Date.now() - hours * 60 * 60 * 1000)

    // Get total threats
    const { count: totalThreats } = await adminSupabase
      .from('security_llm_threat_events')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', since.toISOString())

    // Get blocked threats
    const { count: blockedThreats } = await adminSupabase
      .from('security_llm_threat_events')
      .select('*', { count: 'exact', head: true })
      .eq('blocked', true)
      .gte('created_at', since.toISOString())

    // Get rate limit violations
    const { count: violations } = await adminSupabase
      .from('security_llm_rate_limit_violations')
      .select('*', { count: 'exact', head: true })
      .eq('blocked', true)
      .gte('violation_timestamp', since.toISOString())

    // Get high threat scores
    const { count: highThreatScore } = await adminSupabase
      .from('security_llm_input_logs')
      .select('*', { count: 'exact', head: true })
      .gte('threat_score', 60)
      .gte('created_at', since.toISOString())

    return NextResponse.json({
      stats: {
        totalThreats: totalThreats || 0,
        blockedThreats: blockedThreats || 0,
        rateLimitViolations: violations || 0,
        highThreatScore: highThreatScore || 0
      }
    })
  } catch (error: any) {
    console.error('Error getting security stats:', error)
    return NextResponse.json(
      { error: 'Failed to get stats', details: error.message },
      { status: 500 }
    )
  }
}

