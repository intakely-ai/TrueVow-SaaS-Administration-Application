import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * POST /api/v1/sales/pipeline/automation
 * Create stage automation rule
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      from_stage_id,
      to_stage_id,
      trigger_condition,
      action_type,
      action_config
    } = body

    if (!from_stage_id || !to_stage_id || !trigger_condition || !action_type || !action_config) {
      return NextResponse.json(
        { error: 'Missing required fields: from_stage_id, to_stage_id, trigger_condition, action_type, action_config' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_stage_automation')
      .insert({
        from_stage_id,
        to_stage_id,
        trigger_condition,
        action_type,
        action_config,
        is_active: true
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating stage automation:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ automation: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/pipeline/automation:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/sales/pipeline/automation
 * Get all stage automation rules
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const fromStageId = searchParams.get('from_stage_id')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('sales_stage_automation')
      .select(`
        *,
        from_stage:sales_pipeline_stages!from_stage_id (
          stage_id,
          stage_name,
          stage_code
        ),
        to_stage:sales_pipeline_stages!to_stage_id (
          stage_id,
          stage_name,
          stage_code
        )
      `)
      .order('created_at', { ascending: false })

    if (fromStageId) {
      query = query.eq('from_stage_id', fromStageId)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching stage automation:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ automations: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/pipeline/automation:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

