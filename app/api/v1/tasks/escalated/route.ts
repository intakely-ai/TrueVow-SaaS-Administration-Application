import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/tasks/escalated
 * Get all escalated tasks
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get escalated tasks with escalation details
    const { data: escalations, error } = await adminSupabase
      .from('system_task_escalations')
      .select(`
        *,
        system_tasks (
          task_id,
          task_title,
          task_description,
          status,
          priority,
          due_date
        )
      `)
      .order('escalated_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: 'Failed to get escalated tasks' }, { status: 500 })
    }

    // Map to include task details
    const tasks = escalations?.map(escalation => ({
      taskId: escalation.task_id,
      taskTitle: (escalation.system_tasks as any)?.task_title || 'Unknown',
      escalationReason: escalation.escalation_reason,
      escalationLevel: escalation.escalation_level,
      escalatedFrom: escalation.escalated_from,
      escalatedTo: escalation.escalated_to,
      escalatedAt: escalation.escalated_at,
      status: escalation.status
    })) || []

    return NextResponse.json({ tasks })
  } catch (error: any) {
    console.error('Error getting escalated tasks:', error)
    return NextResponse.json(
      { error: 'Failed to get escalated tasks', details: error.message },
      { status: 500 }
    )
  }
}

