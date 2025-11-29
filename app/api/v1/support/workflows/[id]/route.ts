import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/workflows/[id]
 * Get a single workflow
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const workflowId = params.id

    const { data: workflow, error } = await adminSupabase
      .from('support_automation_workflows')
      .select('*')
      .eq('workflow_id', workflowId)
      .is('deleted_at', null)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Workflow not found' }, { status: 404 })
      }
      logger.error('Error fetching workflow:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ workflow })
  } catch (error: any) {
    logger.error('Error fetching workflow:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/support/workflows/[id]
 * Update a workflow
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_AUTOMATION_RULES)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to update workflows' }, { status: 403 })
    }

    const workflowId = params.id
    const body = await request.json()

    // If workflow_definition is being updated, validate it
    if (body.workflow_definition) {
      if (!body.workflow_definition.nodes || !Array.isArray(body.workflow_definition.nodes)) {
        return NextResponse.json({ error: 'Invalid workflow_definition: missing nodes array' }, { status: 400 })
      }
    }

    const { data: workflow, error } = await adminSupabase
      .from('support_automation_workflows')
      .update({
        ...body,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      })
      .eq('workflow_id', workflowId)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Workflow not found' }, { status: 404 })
      }
      logger.error('Error updating workflow:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ workflow })
  } catch (error: any) {
    logger.error('Error updating workflow:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/workflows/[id]
 * Delete a workflow (soft delete)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_AUTOMATION_RULES)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to delete workflows' }, { status: 403 })
    }

    const workflowId = params.id

    const { error } = await adminSupabase
      .from('support_automation_workflows')
      .update({ deleted_at: new Date().toISOString() })
      .eq('workflow_id', workflowId)

    if (error) {
      logger.error('Error deleting workflow:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting workflow:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

