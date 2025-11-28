import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * PATCH /api/v1/tenants/[tenant_id]/calendar/assignments/[assignment_id]
 * Update a calendar assignment
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { tenant_id: string; assignment_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { calendar_name, is_primary } = body

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (calendar_name !== undefined) {
      updateData.calendar_name = calendar_name
    }
    if (is_primary !== undefined) {
      updateData.is_primary = is_primary
    }

    const { data: assignment, error } = await adminSupabase
      .from('tenant_calendar_assignments')
      .update(updateData)
      .eq('assignment_id', params.assignment_id)
      .eq('tenant_id', params.tenant_id)
      .select()
      .single()

    if (error) {
      console.error('Error updating calendar assignment:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ assignment })
  } catch (error: any) {
    console.error('Error updating calendar assignment:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/tenants/[tenant_id]/calendar/assignments/[assignment_id]
 * Delete a calendar assignment
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { tenant_id: string; assignment_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { error } = await adminSupabase
      .from('tenant_calendar_assignments')
      .delete()
      .eq('assignment_id', params.assignment_id)
      .eq('tenant_id', params.tenant_id)

    if (error) {
      console.error('Error deleting calendar assignment:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting calendar assignment:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

