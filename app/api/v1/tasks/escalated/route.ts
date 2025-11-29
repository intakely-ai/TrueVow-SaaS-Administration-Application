import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tasks/escalated
 * Get all escalated tasks
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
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
      throw ApiErrors.INTERNAL_ERROR()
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

    return createSuccessResponse({ tasks  })
  } catch (error: any) {
    logger.error('Error getting escalated tasks:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

