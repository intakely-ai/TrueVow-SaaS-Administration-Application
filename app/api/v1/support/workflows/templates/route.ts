import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/workflows/templates
 * Get workflow templates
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
      return NextResponse.json({ error: 'Forbidden: No permission to view templates' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')

    let query = adminSupabase
      .from('support_automation_workflow_templates')
      .select('*')
      .order('usage_count', { ascending: false })
      .order('template_name', { ascending: true })

    if (category) {
      query = query.eq('template_category', category)
    }

    const { data: templates, error } = await query

    if (error) {
      logger.error('Error fetching templates:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ templates: templates || [] })
  } catch (error: any) {
    logger.error('Error fetching templates:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/workflows/templates
 * Create a workflow from a template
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
    const { template_id, workflow_name, workflow_description } = body

    if (!template_id) {
      return NextResponse.json({ error: 'Missing required field: template_id' }, { status: 400 })
    }

    // Get template
    const { data: template, error: templateError } = await adminSupabase
      .from('support_automation_workflow_templates')
      .select('*')
      .eq('template_id', template_id)
      .single()

    if (templateError || !template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    // Increment template usage
    await adminSupabase
      .from('support_automation_workflow_templates')
      .update({ usage_count: (template.usage_count || 0) + 1 })
      .eq('template_id', template_id)

    // Extract trigger_type from workflow_definition (first trigger node)
    const triggerNode = template.workflow_definition.nodes?.find((n: any) => n.type === 'trigger')
    const triggerType = triggerNode?.data?.trigger_type || 'ticket_created'

    // Create workflow from template
    const { data: workflow, error: workflowError } = await adminSupabase
      .from('support_automation_workflows')
      .insert({
        workflow_name: workflow_name || `${template.template_name} (Copy)`,
        workflow_description: workflow_description || template.template_description,
        workflow_definition: template.workflow_definition,
        trigger_type: triggerType,
        is_active: false,  // Start as inactive so user can review
        is_draft: true,
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single()

    if (workflowError) {
      logger.error('Error creating workflow from template:', workflowError)
      return NextResponse.json({ error: workflowError.message }, { status: 500 })
    }

    return NextResponse.json({ workflow }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating workflow from template:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

