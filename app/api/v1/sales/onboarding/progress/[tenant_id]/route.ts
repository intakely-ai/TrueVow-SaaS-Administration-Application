import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/sales/onboarding/progress/[tenant_id]
 * Get onboarding progress for tenant
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get progress
    const { data: progress, error: progressError } = await adminSupabase
      .from('sales_onboarding_progress')
      .select(`
        *,
        sales_onboarding_templates:template_id (
          template_id,
          template_name,
          workflow_steps
        )
      `)
      .eq('tenant_id', params.tenant_id)
      .single()

    if (progressError && progressError.code !== 'PGRST116') {
      logger.error('Error fetching onboarding progress:', progressError)
      return NextResponse.json({ error: progressError.message }, { status: 500 })
    }

    // Get tasks
    const { data: tasks, error: tasksError } = await adminSupabase
      .from('sales_onboarding_tasks')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .order('step_number', { ascending: true })

    if (tasksError) {
      logger.error('Error fetching onboarding tasks:', tasksError)
      return NextResponse.json({ error: tasksError.message }, { status: 500 })
    }

    // Calculate progress percentage if not set
    let progressPercentage = 0
    if (progress && progress.total_steps > 0) {
      progressPercentage = Math.round((progress.completed_steps / progress.total_steps) * 100)
    } else if (tasks && tasks.length > 0) {
      const completedTasks = tasks.filter(t => t.status === 'completed').length
      progressPercentage = Math.round((completedTasks / tasks.length) * 100)
    }

    return NextResponse.json({
      progress: progress || null,
      tasks: tasks || [],
      progress_percentage: progressPercentage
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/onboarding/progress/[tenant_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

