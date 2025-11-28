import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/sales/provisioning/workflows
 * Get all provisioning workflows
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const workflowType = searchParams.get('workflow_type')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('sales_provisioning_workflows')
      .select('*')
      .order('created_at', { ascending: false })

    if (workflowType) {
      query = query.eq('workflow_type', workflowType)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching provisioning workflows:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ workflows: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/provisioning/workflows:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/provisioning/workflows
 * Create new provisioning workflow
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      workflow_name,
      workflow_type,
      provisioning_steps,
      estimated_duration_minutes
    } = body

    if (!workflow_name || !workflow_type || !provisioning_steps || !Array.isArray(provisioning_steps)) {
      return NextResponse.json(
        { error: 'Missing required fields: workflow_name, workflow_type, provisioning_steps (array)' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_provisioning_workflows')
      .insert({
        workflow_name,
        workflow_type,
        provisioning_steps,
        estimated_duration_minutes,
        is_active: true
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating provisioning workflow:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ workflow: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/provisioning/workflows:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

