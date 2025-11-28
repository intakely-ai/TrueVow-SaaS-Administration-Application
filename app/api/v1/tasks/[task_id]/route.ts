import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/tasks/[task_id]
 * Get a specific task
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { task_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await adminSupabase
      .from('system_tasks')
      .select('*')
      .eq('task_id', params.task_id)
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    return NextResponse.json({ task: data })
  } catch (error: any) {
    console.error('Error getting task:', error)
    return NextResponse.json(
      { error: 'Failed to get task', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/v1/tasks/[task_id]
 * Update task
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { task_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { status, priority, assignedTo, dueDate, allocatedHours } = body

    const updates: any = {}
    if (status !== undefined) {
      updates.status = status
      if (status === 'in_progress' && !updates.started_at) {
        updates.started_at = new Date().toISOString()
      }
      if (status === 'completed') {
        updates.completed_at = new Date().toISOString()
        updates.completion_date = new Date().toISOString().split('T')[0]
      }
    }
    if (priority !== undefined) updates.priority = priority
    if (assignedTo !== undefined) updates.assigned_to = assignedTo
    if (dueDate !== undefined) updates.due_date = dueDate
    if (allocatedHours !== undefined) updates.allocated_hours = allocatedHours
    updates.updated_at = new Date().toISOString()
    updates.last_activity_at = new Date().toISOString()

    const { data, error } = await adminSupabase
      .from('system_tasks')
      .update(updates)
      .eq('task_id', params.task_id)
      .select()
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
    }

    return NextResponse.json({ task: data })
  } catch (error: any) {
    console.error('Error updating task:', error)
    return NextResponse.json(
      { error: 'Failed to update task', details: error.message },
      { status: 500 }
    )
  }
}

