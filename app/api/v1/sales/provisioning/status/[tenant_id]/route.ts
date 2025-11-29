import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/sales/provisioning/status/[tenant_id]
 * Get provisioning status for a tenant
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

    // Get latest execution
    const { data: execution, error: executionError } = await adminSupabase
      .from('sales_provisioning_executions')
      .select(`
        *,
        sales_provisioning_workflows:workflow_id (
          workflow_id,
          workflow_name,
          workflow_type,
          provisioning_steps,
          estimated_duration_minutes
        )
      `)
      .eq('tenant_id', params.tenant_id)
      .order('started_at', { ascending: false })
      .limit(1)
      .single()

    if (executionError && executionError.code !== 'PGRST116') {
      logger.error('Error fetching provisioning execution:', executionError)
      return NextResponse.json({ error: executionError.message }, { status: 500 })
    }

    // Get containers
    const { data: containers, error: containersError } = await adminSupabase
      .from('sales_container_provisioning')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .order('created_at', { ascending: false })

    if (containersError) {
      logger.error('Error fetching containers:', containersError)
      return NextResponse.json({ error: containersError.message }, { status: 500 })
    }

    // Get implementation tasks
    const { data: tasks, error: tasksError } = await adminSupabase
      .from('sales_implementation_tasks')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .order('created_at', { ascending: false })

    if (tasksError) {
      logger.error('Error fetching implementation tasks:', tasksError)
      return NextResponse.json({ error: tasksError.message }, { status: 500 })
    }

    return NextResponse.json({
      execution: execution || null,
      containers: containers || [],
      tasks: tasks || []
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/provisioning/status/[tenant_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

