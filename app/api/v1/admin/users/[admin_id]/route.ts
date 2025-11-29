import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/admin/users/[admin_id]
 * Get a specific admin user
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { admin_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: adminUser, error } = await adminSupabase
      .from('system_admin_users')
      .select('*')
      .eq('admin_id', params.admin_id)
      .is('deleted_at', null)
      .single()

    if (error || !adminUser) {
      return NextResponse.json({ error: 'Admin user not found' }, { status: 404 })
    }

    // Don't return sensitive data
    const { mfa_secret, ...sanitized } = adminUser

    return NextResponse.json({ user: sanitized })
  } catch (error: any) {
    logger.error('Error fetching admin user:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/admin/users/[admin_id]
 * Update an admin user
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { admin_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to update admin users
    const { requirePermission } = await import('@/lib/auth/permissions')
    await requirePermission(user.id, { resource: 'system_admin_users', action: 'write' })
    // For now, allow all authenticated users

    const body = await request.json()
    const { first_name, last_name, title, role, is_active, mfa_enabled } = body

    // Get current user for audit log
    const { data: currentUser } = await adminSupabase
      .from('system_admin_users')
      .select('*')
      .eq('admin_id', params.admin_id)
      .single()

    if (!currentUser) {
      return NextResponse.json({ error: 'Admin user not found' }, { status: 404 })
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (first_name !== undefined) updateData.first_name = first_name
    if (last_name !== undefined) updateData.last_name = last_name
    if (title !== undefined) updateData.title = title || null
    if (role !== undefined) updateData.role = role
    if (is_active !== undefined) updateData.is_active = is_active
    if (mfa_enabled !== undefined) updateData.mfa_enabled = mfa_enabled

    const { data: updatedUser, error } = await adminSupabase
      .from('system_admin_users')
      .update(updateData)
      .eq('admin_id', params.admin_id)
      .select()
      .single()

    if (error) {
      logger.error('Error updating admin user:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'user_management',
      event_category: 'admin_user_updated',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'admin_user',
      target_id: params.admin_id,
      old_value: currentUser,
      new_value: updatedUser,
    } as any)

    // Don't return sensitive data
    const { mfa_secret, ...sanitized } = updatedUser

    return NextResponse.json({ user: sanitized })
  } catch (error: any) {
    logger.error('Error updating admin user:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/admin/users/[admin_id]
 * Delete (soft delete) an admin user
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { admin_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to delete admin users
    const { requirePermission } = await import('@/lib/auth/permissions')
    await requirePermission(user.id, { resource: 'system_admin_users', action: 'delete' })
    // Prevent deleting yourself
    if (params.admin_id === user.id) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 })
    }

    // Soft delete
    const { error } = await adminSupabase
      .from('system_admin_users')
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: user.id,
        is_active: false, // Also deactivate
      })
      .eq('admin_id', params.admin_id)

    if (error) {
      logger.error('Error deleting admin user:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'user_management',
      event_category: 'admin_user_deleted',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'admin_user',
      target_id: params.admin_id,
    } as any)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting admin user:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

