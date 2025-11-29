import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tasks/[task_id]
 * Get a specific task
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { task_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data, error } = await adminSupabase
      .from('system_tasks')
      .select('*')
      .eq('task_id', params.task_id)
      .single()

    if (error || !data) {
      throw ApiErrors.NOT_FOUND('Task not found')
    }

    return createSuccessResponse({ task: data  })
  } catch (error: any) {
    logger.error('Error getting task:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * PATCH /api/v1/tasks/[task_id]
 * Update task
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { task_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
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
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ task: data  })
  } catch (error: any) {
    logger.error('Error updating task:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

