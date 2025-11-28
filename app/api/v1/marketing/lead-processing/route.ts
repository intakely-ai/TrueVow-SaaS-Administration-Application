import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * POST /api/v1/marketing/lead-processing
 * Process a lead through automated workflow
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
      workflow_type,
      workflow_steps
    } = body

    if (!lead_id || !workflow_type) {
      return NextResponse.json(
        { error: 'Missing required fields: lead_id, workflow_type' },
        { status: 400 }
      )
    }

    // Verify lead exists
    const { data: lead, error: leadError } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', lead_id)
      .single()

    if (leadError || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    // Create processing record
    const { data, error } = await adminSupabase
      .from('marketing_lead_processing')
      .insert({
        lead_id,
        workflow_type,
        workflow_steps: workflow_steps || [],
        processing_status: 'processing',
        current_step: 0
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating lead processing:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // TODO: Execute automated workflow steps
    // This would trigger qualification, routing, notifications, etc.

    return NextResponse.json({
      processing: data,
      message: 'Lead processing started'
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/marketing/lead-processing:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/marketing/lead-processing
 * Get lead processing records
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const leadId = searchParams.get('lead_id')
    const status = searchParams.get('processing_status')

    let query = adminSupabase
      .from('marketing_lead_processing')
      .select(`
        *,
        leads:lead_id (
          lead_id,
          firm_name,
          contact_name
        )
      `)
      .order('created_at', { ascending: false })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('processing_status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching lead processing:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ processing: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/marketing/lead-processing:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

