import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/tasks/[task_id]/dependencies
 * Get all dependencies for a task
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { task_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const taskId = params.task_id

    // Get dependencies where this task depends on others
    const { data: dependencies, error } = await adminSupabase
      .from('system_task_dependencies')
      .select(`
        dependency_id,
        task_id,
        depends_on_task_id,
        dependency_type,
        system_tasks!depends_on_task_id (
          task_id,
          task_title,
          status
        )
      `)
      .eq('task_id', taskId)

    if (error) {
      logger.error('Error fetching dependencies:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Format dependencies
    const formattedDependencies = (dependencies || []).map((dep: any) => ({
      dependencyId: dep.dependency_id,
      taskId: dep.task_id,
      dependsOnTaskId: dep.depends_on_task_id,
      dependsOnTaskTitle: dep.system_tasks?.task_title || 'Unknown Task',
      dependsOnTaskStatus: dep.system_tasks?.status || 'unknown',
      dependencyType: dep.dependency_type || 'blocks',
    }))

    return NextResponse.json({ dependencies: formattedDependencies })
  } catch (error: any) {
    logger.error('Error in GET dependencies:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/tasks/[task_id]/dependencies
 * Add a dependency to a task
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { task_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const taskId = params.task_id
    const body = await request.json()
    const { dependsOnTaskId, dependencyType } = body

    if (!dependsOnTaskId) {
      return NextResponse.json({ error: 'dependsOnTaskId is required' }, { status: 400 })
    }

    // Check for circular dependencies
    const { data: existing } = await adminSupabase
      .from('system_task_dependencies')
      .select('task_id')
      .eq('task_id', dependsOnTaskId)
      .eq('depends_on_task_id', taskId)
      .single()

    if (existing) {
      return NextResponse.json(
        { error: 'Circular dependency detected' },
        { status: 400 }
      )
    }

    const { data: dependency, error } = await adminSupabase
      .from('system_task_dependencies')
      .insert({
        task_id: taskId,
        depends_on_task_id: dependsOnTaskId,
        dependency_type: dependencyType || 'blocks',
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating dependency:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ dependency }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST dependency:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

