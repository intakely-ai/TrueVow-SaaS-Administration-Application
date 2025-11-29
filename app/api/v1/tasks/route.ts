import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { createTask, autoAssignTask, getUserTasks } from '@/lib/tasks/taskManager'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tasks
 * Get tasks for the current user
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const autoAssign = searchParams.get('auto_assign') === 'true'

    const tasks = await getUserTasks(user.id, status || undefined, priority || undefined)

    return createSuccessResponse({ tasks  })
  } catch (error: any) {
    logger.error('Error getting tasks:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/tasks
 * Create a new task
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      taskTitle,
      taskDescription,
      taskType,
      assignedTo,
      requiredRole,
      requiredSkills,
      estimatedHours,
      allocatedHours,
      priority,
      dueDate,
      dueDatetime,
      startDate,
      relatedModule,
      relatedRecordId,
      relatedRecordType,
      tags,
      category,
      autoAssign: autoAssignTaskFlag
    } = body

    if (!taskTitle || !taskType) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: taskTitle, taskType')
    }

    let task
    if (autoAssignTaskFlag || !assignedTo) {
      // Auto-assign based on role
      task = await autoAssignTask({
        taskTitle,
        taskDescription,
        taskType,
        requiredRole,
        requiredSkills,
        estimatedHours,
        priority,
        dueDate,
        relatedModule,
        relatedRecordId
      })
    } else {
      // Manual assignment
      task = await createTask({
        taskTitle,
        taskDescription,
        taskType,
        assignedTo,
        assignedBy: user.id,
        requiredRole,
        requiredSkills,
        estimatedHours,
        allocatedHours,
        priority,
        dueDate,
        dueDatetime,
        startDate,
        relatedModule,
        relatedRecordId,
        relatedRecordType,
        tags,
        category
      })
    }

    if (!task) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ task  }, 201)
  } catch (error: any) {
    logger.error('Error creating task:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

