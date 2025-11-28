import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/calendar/connections
 * Get calendar connections for a tenant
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

    const { data: connections, error } = await adminSupabase
      .from('tenant_calendar_connections')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching calendar connections:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ connections: connections || [], count: connections?.length || 0 })
  } catch (error: any) {
    console.error('Error fetching calendar connections:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/calendar/connections
 * Create a new calendar connection
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, provider, calendar_id, calendar_name, sync_enabled, credentials } = body

    if (!tenant_id || !provider || !calendar_id) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, provider, calendar_id' },
        { status: 400 }
      )
    }

    const { data: connection, error } = await adminSupabase
      .from('tenant_calendar_connections')
      .insert({
        tenant_id,
        provider,
        calendar_id,
        calendar_name: calendar_name || null,
        sync_enabled: sync_enabled || false,
        credentials: credentials || {},
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating calendar connection:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ connection }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating calendar connection:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

