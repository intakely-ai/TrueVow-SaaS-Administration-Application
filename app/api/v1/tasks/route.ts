import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { createTask, autoAssignTask, getUserTasks } from '@/lib/tasks/taskManager'

/**
 * GET /api/v1/tasks
 * Get tasks for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const autoAssign = searchParams.get('auto_assign') === 'true'

    const tasks = await getUserTasks(user.id, status || undefined, priority || undefined)

    return NextResponse.json({ tasks })
  } catch (error: any) {
    console.error('Error getting tasks:', error)
    return NextResponse.json(
      { error: 'Failed to get tasks', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/tasks
 * Create a new task
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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
      return NextResponse.json(
        { error: 'Missing required fields: taskTitle, taskType' },
        { status: 400 }
      )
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
      return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
    }

    return NextResponse.json({ task }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating task:', error)
    return NextResponse.json(
      { error: 'Failed to create task', details: error.message },
      { status: 500 }
    )
  }
}

