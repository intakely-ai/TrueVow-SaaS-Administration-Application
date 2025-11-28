import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/calendar/staff
 * Get staff members with calendar assignments for a tenant
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')

    if (!tenantId) {
      return NextResponse.json({ error: 'tenant_id is required' }, { status: 400 })
    }

    // Get staff/users for tenant
    const { data: staff, error } = await adminSupabase
      .from('core_users')
      .select(`
        user_id,
        first_name,
        last_name,
        email,
        role,
        tenant_calendar_assignments (
          assignment_id,
          is_primary,
          sync_enabled,
          tenant_calendar_connections (
            connection_id,
            calendar_name,
            provider,
            sync_status
          )
        )
      `)
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('first_name', { ascending: true })

    if (error) {
      console.error('Error fetching staff:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Transform to frontend format
    const transformed = (staff || []).map((s: any) => ({
      id: s.user_id,
      name: `${s.first_name} ${s.last_name}`,
      role: s.role,
      email: s.email,
      color: `#${Math.floor(Math.random() * 16777215).toString(16)}`, // Random color for calendar
      calendars: (s.tenant_calendar_assignments || []).map((a: any) => ({
        assignment_id: a.assignment_id,
        is_primary: a.is_primary,
        sync_enabled: a.sync_enabled,
        calendar_name: a.tenant_calendar_connections?.calendar_name,
        provider: a.tenant_calendar_connections?.provider,
        sync_status: a.tenant_calendar_connections?.sync_status,
      })),
    }))

    return NextResponse.json({ staff: transformed })
  } catch (error: any) {
    console.error('Error fetching staff:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}


