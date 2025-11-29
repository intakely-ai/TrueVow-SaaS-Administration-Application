import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * PATCH /api/v1/support/ai/capabilities/[id]
 * Update an AI capability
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
      return NextResponse.json({ error: 'Forbidden: No permission to update capabilities' }, { status: 403 })
    }

    const capabilityId = params.id
    const body = await request.json()

    const { data: capability, error } = await adminSupabase
      .from('ai_customer_service_capabilities')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
      })
      .eq('capability_id', capabilityId)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Capability not found' }, { status: 404 })
      }
      logger.error('Error updating capability:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ capability })
  } catch (error: any) {
    logger.error('Error updating capability:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/ai/capabilities/[id]
 * Delete an AI capability (soft delete)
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
      return NextResponse.json({ error: 'Forbidden: No permission to delete capabilities' }, { status: 403 })
    }

    const capabilityId = params.id

    const { error } = await adminSupabase
      .from('ai_customer_service_capabilities')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('capability_id', capabilityId)

    if (error) {
      logger.error('Error deleting capability:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting capability:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

