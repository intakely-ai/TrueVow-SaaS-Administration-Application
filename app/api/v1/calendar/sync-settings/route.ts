import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/calendar/sync-settings
 * Get calendar sync settings for a tenant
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

    const { data: settings, error } = await adminSupabase
      .from('tenant_calendar_sync_settings')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = no rows returned, which is OK for settings
      console.error('Error fetching calendar sync settings:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ settings: settings || null })
  } catch (error: any) {
    console.error('Error fetching calendar sync settings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/calendar/sync-settings
 * Update calendar sync settings
 */
export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, sync_frequency, sync_direction, conflict_resolution, auto_sync_enabled } = body

    if (!tenant_id) {
      return NextResponse.json({ error: 'tenant_id is required' }, { status: 400 })
    }

    const { data: settings, error } = await adminSupabase
      .from('tenant_calendar_sync_settings')
      .upsert({
        tenant_id,
        sync_frequency: sync_frequency || 'realtime',
        sync_direction: sync_direction || 'bidirectional',
        conflict_resolution: conflict_resolution || 'tenant_wins',
        auto_sync_enabled: auto_sync_enabled !== undefined ? auto_sync_enabled : true,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error('Error updating calendar sync settings:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ settings })
  } catch (error: any) {
    console.error('Error updating calendar sync settings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

