import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'

/**
 * PATCH /api/v1/support/cs-territories/[id]
 * Update a CS territory assignment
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
      return NextResponse.json({ error: 'Forbidden: No permission to manage territories' }, { status: 403 })
    }

    const assignmentId = params.id
    const body = await request.json()

    const { data: assignment, error } = await adminSupabase
      .from('support_cs_territory_assignments')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
      })
      .eq('assignment_id', assignmentId)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Assignment not found' }, { status: 404 })
      }
      console.error('Error updating CS territory:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ assignment })
  } catch (error: any) {
    console.error('Error updating CS territory:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/cs-territories/[id]
 * Delete a CS territory assignment (soft delete)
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
      return NextResponse.json({ error: 'Forbidden: No permission to delete territories' }, { status: 403 })
    }

    const assignmentId = params.id

    const { error } = await adminSupabase
      .from('support_cs_territory_assignments')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('assignment_id', assignmentId)

    if (error) {
      console.error('Error deleting CS territory:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting CS territory:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

