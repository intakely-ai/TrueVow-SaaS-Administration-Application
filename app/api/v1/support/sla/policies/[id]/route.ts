import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * PATCH /api/v1/support/sla/policies/[id]
 * Update an SLA policy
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
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to update SLA policies' }, { status: 403 })
    }

    const policyId = params.id
    const body = await request.json()

    const { data: policy, error } = await adminSupabase
      .from('support_sla_policies')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
      })
      .eq('policy_id', policyId)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Policy not found' }, { status: 404 })
      }
      logger.error('Error updating SLA policy:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ policy })
  } catch (error: any) {
    logger.error('Error updating SLA policy:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/sla/policies/[id]
 * Delete an SLA policy (soft delete)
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
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to delete SLA policies' }, { status: 403 })
    }

    const policyId = params.id

    const { error } = await adminSupabase
      .from('support_sla_policies')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('policy_id', policyId)

    if (error) {
      logger.error('Error deleting SLA policy:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting SLA policy:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

