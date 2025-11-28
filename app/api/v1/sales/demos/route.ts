import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/sales/demos
 * Get all demos
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const leadId = searchParams.get('lead_id')
    const status = searchParams.get('demo_status')
    const presenterId = searchParams.get('presenter_id')

    let query = adminSupabase
      .from('sales_demos')
      .select(`
        *,
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        ),
        sales_scripts:demo_script_id (
          script_id,
          script_name
        )
      `)
      .order('scheduled_at', { ascending: false })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('demo_status', status)
    }
    if (presenterId) {
      query = query.eq('presenter_id', presenterId)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching demos:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ demos: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/demos:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/demos
 * Schedule a demo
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
      demo_type,
      scheduled_at,
      duration_minutes = 30,
      demo_url,
      demo_script_id,
      presenter_id
    } = body

    if (!lead_id || !demo_type || !scheduled_at) {
      return NextResponse.json(
        { error: 'Missing required fields: lead_id, demo_type, scheduled_at' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_demos')
      .insert({
        lead_id,
        demo_type,
        scheduled_at,
        duration_minutes,
        demo_url,
        demo_script_id,
        presenter_id: presenter_id || user.id,
        demo_status: 'scheduled'
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating demo:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ demo: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/demos:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

