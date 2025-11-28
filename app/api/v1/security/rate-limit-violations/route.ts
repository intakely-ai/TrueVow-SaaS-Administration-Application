import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/security/rate-limit-violations
 * Get recent rate limit violations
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
    const limit = parseInt(searchParams.get('limit') || '50')
    const hours = parseInt(searchParams.get('hours') || '24')

    const since = new Date(Date.now() - hours * 60 * 60 * 1000)

    const { data: violations, error } = await adminSupabase
      .from('security_llm_rate_limit_violations')
      .select('*')
      .eq('blocked', true)
      .gte('violation_timestamp', since.toISOString())
      .order('violation_timestamp', { ascending: false })
      .limit(limit)

    if (error) {
      return NextResponse.json({ error: 'Failed to get violations' }, { status: 500 })
    }

    return NextResponse.json({ violations: violations || [] })
  } catch (error: any) {
    console.error('Error getting violations:', error)
    return NextResponse.json(
      { error: 'Failed to get violations', details: error.message },
      { status: 500 }
    )
  }
}

