import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/timesheet/entries
 * Get timesheet entries (from Tenant App)
 * 
 * Tenant App sends timesheet data here for centralized tracking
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
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('start_time', { ascending: false })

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
      console.error('Error fetching timesheet entries:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ entries: entries || [] })
  } catch (error: any) {
    console.error('Error fetching timesheet entries:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/timesheet/entries
 * Create/update timesheet entry (from Tenant App)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      tenant_id,
      entry_id,
      user_id,
      client_id,
      matter_id,
      session_id,
      activity_description,
      start_time,
      end_time,
      duration_minutes,
      is_billable,
      billing_rate,
      notes,
    } = body

    if (!tenant_id || !user_id || !start_time) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, user_id, start_time' },
        { status: 400 }
      )
    }

    // Calculate duration if not provided
    const calculatedDuration = duration_minutes || (end_time 
      ? Math.floor((new Date(end_time).getTime() - new Date(start_time).getTime()) / 60000)
      : null)

    const entryData: any = {
      tenant_id,
      user_id,
      client_id: client_id || null,
      matter_id: matter_id || null,
      session_id: session_id || null,
      activity_description: activity_description || '',
      start_time,
      end_time: end_time || null,
      duration_minutes: calculatedDuration,
      is_billable: is_billable !== undefined ? is_billable : true,
      billing_rate: billing_rate || null,
      notes: notes || null,
    }

    let entry

    if (entry_id) {
      // Update existing entry
      const { data: updatedEntry, error: updateError } = await adminSupabase
        .from('system_timesheet_entries')
        .update({
          ...entryData,
          updated_at: new Date().toISOString(),
        })
        .eq('entry_id', entry_id)
        .eq('tenant_id', tenant_id)
        .select()
        .single()

      if (updateError) {
        console.error('Error updating timesheet entry:', updateError)
        return NextResponse.json({ error: updateError.message }, { status: 500 })
      }

      entry = updatedEntry
    } else {
      // Create new entry
      const { data: newEntry, error: createError } = await adminSupabase
        .from('system_timesheet_entries')
        .insert(entryData)
        .select()
        .single()

      if (createError) {
        console.error('Error creating timesheet entry:', createError)
        return NextResponse.json({ error: createError.message }, { status: 500 })
      }

      entry = newEntry
    }

    return NextResponse.json({ entry }, { status: entry_id ? 200 : 201 })
  } catch (error: any) {
    console.error('Error saving timesheet entry:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

