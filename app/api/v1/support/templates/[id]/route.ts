import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * PATCH /api/v1/support/templates/[id]
 * Update a template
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

    const templateId = params.id
    const body = await request.json()

    // Check if user owns this template or has permission
    const { data: existingTemplate } = await adminSupabase
      .from('support_email_templates')
      .select('created_by, is_shared')
      .eq('template_id', templateId)
      .single()

    if (!existingTemplate) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    // Only owner or admin can update
    if (existingTemplate.created_by !== user.id) {
      const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
      if (!hasManagePermission) {
        return NextResponse.json({ error: 'Forbidden: Cannot update template' }, { status: 403 })
      }
    }

    // Extract variables if body/subject changed
    let variables = existingTemplate.variables || []
    if (body.template_body || body.template_subject) {
      const variableRegex = /\{\{(\w+)\}\}/g
      const newVariables: string[] = []
      let match
      const textToCheck = (body.template_body || '') + ' ' + (body.template_subject || '')
      while ((match = variableRegex.exec(textToCheck)) !== null) {
        if (!newVariables.includes(match[1])) {
          newVariables.push(match[1])
        }
      }
      if (newVariables.length > 0) {
        variables = newVariables
      }
    }

    const { data: template, error } = await adminSupabase
      .from('support_email_templates')
      .update({
        ...body,
        variables: variables.length > 0 ? variables : null,
        updated_at: new Date().toISOString(),
      })
      .eq('template_id', templateId)
      .select()
      .single()

    if (error) {
      logger.error('Error updating template:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ template })
  } catch (error: any) {
    logger.error('Error updating template:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/templates/[id]
 * Delete a template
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

    const templateId = params.id

    // Check if user owns this template
    const { data: existingTemplate } = await adminSupabase
      .from('support_email_templates')
      .select('created_by')
      .eq('template_id', templateId)
      .single()

    if (!existingTemplate) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    // Only owner or admin can delete
    if (existingTemplate.created_by !== user.id) {
      const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
      if (!hasManagePermission) {
        return NextResponse.json({ error: 'Forbidden: Cannot delete template' }, { status: 403 })
      }
    }

    const { error } = await adminSupabase
      .from('support_email_templates')
      .update({ deleted_at: new Date().toISOString() })
      .eq('template_id', templateId)

    if (error) {
      logger.error('Error deleting template:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting template:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

