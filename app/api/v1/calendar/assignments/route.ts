import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/calendar/assignments
 * Get attorney calendar assignments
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

    const { data: assignments, error } = await adminSupabase
      .from('tenant_calendar_assignments')
      .select(`
        *,
        core_users (
          user_id,
          first_name,
          last_name,
          email
        ),
        tenant_calendar_connections (
          calendar_id,
          calendar_name,
          provider
        )
      `)
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching calendar assignments:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ assignments: assignments || [], count: assignments?.length || 0 })
  } catch (error: any) {
    console.error('Error fetching calendar assignments:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/calendar/assignments
 * Create a new calendar assignment
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, user_id, calendar_connection_id, is_primary } = body

    if (!tenant_id || !user_id || !calendar_connection_id) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, user_id, calendar_connection_id' },
        { status: 400 }
      )
    }

    const { data: assignment, error } = await adminSupabase
      .from('tenant_calendar_assignments')
      .insert({
        tenant_id,
        user_id,
        calendar_connection_id,
        is_primary: is_primary || false,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating calendar assignment:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ assignment }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating calendar assignment:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

