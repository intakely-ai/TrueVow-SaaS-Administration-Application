import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/admin/audit-log
 * Get audit log entries with filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to view audit logs
    const { requirePermission } = await import('@/lib/auth/permissions')
    await requirePermission(user.id, { resource: 'system_audit_log', action: 'read' })
    // For now, allow all authenticated users

    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = (page - 1) * limit

    const event_category = searchParams.get('event_category')
    const actor_type = searchParams.get('actor_type')
    const actor_email = searchParams.get('actor_email')
    const target_type = searchParams.get('target_type')
    const tenant_id = searchParams.get('tenant_id')
    const start_date = searchParams.get('start_date')
    const end_date = searchParams.get('end_date')
    const search = searchParams.get('search')

    let query = adminSupabase
      .from('system_audit_log')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    // Apply filters
    if (event_category) {
      query = query.eq('event_category', event_category)
    }
    if (actor_type) {
      query = query.eq('actor_type', actor_type)
    }
    if (actor_email) {
      query = query.ilike('actor_email', `%${actor_email}%`)
    }
    if (target_type) {
      query = query.eq('target_type', target_type)
    }
    if (tenant_id) {
      query = query.eq('tenant_id', tenant_id)
    }
    if (start_date) {
      query = query.gte('created_at', `${start_date}T00:00:00Z`)
    }
    if (end_date) {
      query = query.lte('created_at', `${end_date}T23:59:59Z`)
    }
    if (search) {
      query = query.ilike('event_type', `%${search}%`)
    }

    const { data: logs, error, count } = await query

    if (error) {
      console.error('Error fetching audit logs:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      logs: logs || [],
      total: count || 0,
      page,
      limit,
    })
  } catch (error: any) {
    console.error('Error fetching audit logs:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

