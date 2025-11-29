import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/tasks/[task_id]/time-log
 * Log time for a task
 */
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (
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
    const { startTime, endTime, durationMinutes, activityDescription, activityType } = body

    if (!startTime || !endTime || !durationMinutes) {
      return NextResponse.json(
        { error: 'Missing required fields: startTime, endTime, durationMinutes' },
        { status: 400 }
      )
    }

    // Create time log
    const { data: timeLog, error: logError } = await adminSupabase
      .from('system_task_time_logs')
      .insert({
        task_id: params.task_id,
        user_id: user.id,
        start_time: startTime,
        end_time: endTime,
        duration_minutes: durationMinutes,
        activity_description: activityDescription,
        activity_type: activityType || 'work'
      })
      .select()
      .single()

    if (logError) {
      return NextResponse.json({ error: 'Failed to log time' }, { status: 500 })
    }

    // Update task actual hours
    const { data: task } = await adminSupabase
      .from('system_tasks')
      .select('actual_hours')
      .eq('task_id', params.task_id)
      .single()

    if (task) {
      const newActualHours = (parseFloat(task.actual_hours) || 0) + (durationMinutes / 60)
      await adminSupabase
        .from('system_tasks')
        .update({
          actual_hours: newActualHours,
          last_activity_at: new Date().toISOString()
        })
        .eq('task_id', params.task_id)
    }

    return NextResponse.json({ timeLog }, { status: 201 })
  } catch (error: any) {
    logger.error('Error logging time:', error)
    return NextResponse.json(
      { error: 'Failed to log time', details: error.message },
      { status: 500 }
    )
  }
}

