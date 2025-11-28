import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/sales/meetings
 * Get all meetings
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const leadId = searchParams.get('lead_id')
    const status = searchParams.get('meeting_status')
    const meetingType = searchParams.get('meeting_type')

    let query = adminSupabase
      .from('sales_meetings')
      .select(`
        *,
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        )
      `)
      .order('scheduled_at', { ascending: false })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('meeting_status', status)
    }
    if (meetingType) {
      query = query.eq('meeting_type', meetingType)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching meetings:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ meetings: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/meetings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/meetings
 * Schedule a meeting
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      lead_id,
      meeting_type,
      scheduled_at,
      duration_minutes = 60,
      meeting_url,
      agenda,
      attendees
    } = body

    if (!lead_id || !meeting_type || !scheduled_at) {
      return NextResponse.json(
        { error: 'Missing required fields: lead_id, meeting_type, scheduled_at' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_meetings')
      .insert({
        lead_id,
        meeting_type,
        scheduled_at,
        duration_minutes,
        meeting_url,
        agenda,
        attendees: attendees || [],
        meeting_status: 'scheduled'
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating meeting:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ meeting: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/meetings:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

