import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'

/**
 * GET /api/v1/support/workflows
 * Get all automation workflows
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_AUTOMATION_RULES)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view workflows' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const isActive = searchParams.get('is_active')
    const triggerType = searchParams.get('trigger_type')

    let query = adminSupabase
      .from('support_automation_workflows')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    if (triggerType) {
      query = query.eq('trigger_type', triggerType)
    }

    const { data: workflows, error } = await query

    if (error) {
      console.error('Error fetching workflows:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ workflows: workflows || [] })
  } catch (error: any) {
    console.error('Error fetching workflows:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/workflows
 * Create a new automation workflow
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_AUTOMATION_RULES)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to create workflows' }, { status: 403 })
    }

    const body = await request.json()
    const { workflow_name, workflow_description, workflow_definition, trigger_type, is_active, is_draft } = body

    if (!workflow_name || !workflow_definition || !trigger_type) {
      return NextResponse.json({ error: 'Missing required fields: workflow_name, workflow_definition, trigger_type' }, { status: 400 })
    }

    // Validate workflow_definition structure
    if (!workflow_definition.nodes || !Array.isArray(workflow_definition.nodes)) {
      return NextResponse.json({ error: 'Invalid workflow_definition: missing nodes array' }, { status: 400 })
    }

    const { data: workflow, error } = await adminSupabase
      .from('support_automation_workflows')
      .insert({
        workflow_name,
        workflow_description: workflow_description || null,
        workflow_definition,
        trigger_type,
        is_active: is_active !== false,
        is_draft: is_draft || false,
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating workflow:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ workflow }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating workflow:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

