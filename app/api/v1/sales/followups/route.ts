import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/sales/followups
 * Get all follow-ups
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const leadId = searchParams.get('lead_id')
    const status = searchParams.get('followup_status')
    const assignedTo = searchParams.get('assigned_to')

    let query = adminSupabase
      .from('sales_followups')
      .select(`
        *,
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        )
      `)
      .order('scheduled_at', { ascending: true })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('followup_status', status)
    }
    if (assignedTo) {
      query = query.eq('assigned_to', assignedTo)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching follow-ups:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ followups: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/followups:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/followups
 * Schedule a follow-up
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
      followup_type,
      scheduled_at,
      followup_content,
      assigned_to
    } = body

    if (!lead_id || !followup_type || !scheduled_at) {
      return NextResponse.json(
        { error: 'Missing required fields: lead_id, followup_type, scheduled_at' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_followups')
      .insert({
        lead_id,
        followup_type,
        scheduled_at,
        followup_content,
        assigned_to: assigned_to || user.id,
        followup_status: 'scheduled'
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating follow-up:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ followup: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/followups:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

