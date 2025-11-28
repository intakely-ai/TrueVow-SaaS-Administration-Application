import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/admin/health
 * Get system health check results
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const check_type = searchParams.get('check_type')
    const limit = parseInt(searchParams.get('limit') || '100')

    let query = adminSupabase
      .from('system_health_checks')
      .select('*')
      .order('checked_at', { ascending: false })
      .limit(limit)

    if (check_type) {
      query = query.eq('check_type', check_type)
    }

    const { data: checks, error } = await query

    if (error) {
      console.error('Error fetching health checks:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ checks: checks || [] })
  } catch (error: any) {
    console.error('Error fetching health checks:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

