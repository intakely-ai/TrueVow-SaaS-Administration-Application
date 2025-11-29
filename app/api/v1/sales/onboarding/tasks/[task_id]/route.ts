import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * PUT /api/v1/sales/onboarding/tasks/[task_id]
 * Update onboarding task status
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { task_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      status,
      completed_at,
      completion_notes,
      assigned_to,
      due_date
    } = body

    const updateData: any = {
      updated_at: new Date().toISOString()
    }

    if (status !== undefined) updateData.status = status
    if (completed_at !== undefined) updateData.completed_at = completed_at
    if (completion_notes !== undefined) updateData.completion_notes = completion_notes
    if (assigned_to !== undefined) updateData.assigned_to = assigned_to
    if (due_date !== undefined) updateData.due_date = due_date

    // If marking as completed, set completed_at if not provided
    if (status === 'completed' && !completed_at) {
      updateData.completed_at = new Date().toISOString()
    }

    const { data, error } = await adminSupabase
      .from('sales_onboarding_tasks')
      .update(updateData)
      .eq('task_id', params.task_id)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Task not found' }, { status: 404 })
      }
      logger.error('Error updating onboarding task:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Update progress if task was completed
    if (status === 'completed' && data.tenant_id) {
      const { data: progress } = await adminSupabase
        .from('sales_onboarding_progress')
        .select('*')
        .eq('tenant_id', data.tenant_id)
        .single()

      if (progress) {
        const { data: completedTasks } = await adminSupabase
          .from('sales_onboarding_tasks')
          .select('task_id')
          .eq('tenant_id', data.tenant_id)
          .eq('status', 'completed')

        const completedSteps = completedTasks?.length || 0

        await adminSupabase
          .from('sales_onboarding_progress')
          .update({
            completed_steps: completedSteps,
            current_step: Math.max(completedSteps + 1, progress.current_step),
            updated_at: new Date().toISOString()
          })
          .eq('progress_id', progress.progress_id)

        // Check if onboarding is complete
        if (completedSteps >= progress.total_steps) {
          await adminSupabase
            .from('sales_onboarding_progress')
            .update({
              completed_at: new Date().toISOString()
            })
            .eq('progress_id', progress.progress_id)
        }
      }
    }

    return NextResponse.json({ task: data })
  } catch (error: any) {
    logger.error('Error in PUT /api/v1/sales/onboarding/tasks/[task_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

