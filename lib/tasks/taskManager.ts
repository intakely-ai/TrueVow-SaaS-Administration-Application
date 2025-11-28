/**
 * Task Manager
 * 
 * Core task management functions:
 * - Create/assign tasks based on job responsibilities
 * - Time allocation
 * - Task sharing/collaboration
 * - Reminders
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface Task {
  taskId: string
  taskTitle: string
  taskDescription?: string
  taskType: string
  assignedTo: string
  assignedBy?: string
  requiredRole?: string
  requiredSkills?: string[]
  estimatedHours?: number
  allocatedHours?: number
  actualHours: number
  timeRemaining?: number
  priority: 'low' | 'medium' | 'high' | 'urgent' | 'critical'
  status: 'pending' | 'assigned' | 'in_progress' | 'blocked' | 'review' | 'completed' | 'cancelled' | 'escalated'
  dueDate?: string
  dueDatetime?: string
  startDate?: string
  completionDate?: string
  startedAt?: string
  completedAt?: string
  lastActivityAt: string
  isShared: boolean
  sharedWith?: string[]
  relatedModule?: string
  relatedRecordId?: string
  relatedRecordType?: string
  dependsOnTaskId?: string
  blocksTaskId?: string
  tags?: string[]
  category?: string
  createdAt: string
  updatedAt: string
}

/**
 * Create a new task
 */
export async function createTask(task: {
  taskTitle: string
  taskDescription?: string
  taskType: string
  assignedTo: string
  assignedBy?: string
  requiredRole?: string
  requiredSkills?: string[]
  estimatedHours?: number
  allocatedHours?: number
  priority?: 'low' | 'medium' | 'high' | 'urgent' | 'critical'
  dueDate?: string
  dueDatetime?: string
  startDate?: string
  relatedModule?: string
  relatedRecordId?: string
  relatedRecordType?: string
  tags?: string[]
  category?: string
}): Promise<Task | null> {
  try {
    const { data, error } = await adminSupabase
      .from('system_tasks')
      .insert({
        task_title: task.taskTitle,
        task_description: task.taskDescription,
        task_type: task.taskType,
        assigned_to: task.assignedTo,
        assigned_by: task.assignedBy,
        required_role: task.requiredRole,
        required_skills: task.requiredSkills || [],
        estimated_hours: task.estimatedHours,
        allocated_hours: task.allocatedHours,
        priority: task.priority || 'medium',
        due_date: task.dueDate,
        due_datetime: task.dueDatetime,
        start_date: task.startDate,
        related_module: task.relatedModule,
        related_record_id: task.relatedRecordId,
        related_record_type: task.relatedRecordType,
        tags: task.tags || [],
        category: task.category
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating task:', error)
      return null
    }

    return mapTaskFromDb(data)
  } catch (error) {
    console.error('Error creating task:', error)
    return null
  }
}

/**
 * Auto-assign task based on role and availability
 */
export async function autoAssignTask(
  task: {
    taskTitle: string
    taskDescription?: string
    taskType: string
    requiredRole?: string
    requiredSkills?: string[]
    estimatedHours?: number
    priority?: 'low' | 'medium' | 'high' | 'urgent' | 'critical'
    dueDate?: string
    relatedModule?: string
    relatedRecordId?: string
  }
): Promise<Task | null> {
  try {
    // Find available user with required role
    let assignedTo: string | undefined

    if (task.requiredRole) {
      // Find user with role and least active tasks
      const { data: users } = await adminSupabase
        .from('system_admin_users')
        .select('admin_id, role')
        .eq('role', task.requiredRole)
        .eq('is_active', true)

      if (users && users.length > 0) {
        // Find user with least active tasks
        const taskCounts = await Promise.all(
          users.map(async (user) => {
            const { count } = await adminSupabase
              .from('system_tasks')
              .select('*', { count: 'exact', head: true })
              .eq('assigned_to', user.admin_id)
              .in('status', ['pending', 'assigned', 'in_progress'])

            return { userId: user.admin_id, count: count || 0 }
          })
        )

        // Assign to user with least tasks
        const sorted = taskCounts.sort((a, b) => a.count - b.count)
        assignedTo = sorted[0].userId
      }
    }

    if (!assignedTo) {
      console.error('No available user found for auto-assignment')
      return null
    }

    // Create task with auto-assigned user
    return await createTask({
      ...task,
      assignedTo
    })
  } catch (error) {
    console.error('Error auto-assigning task:', error)
    return null
  }
}

/**
 * Share task with team members
 */
export async function shareTask(
  taskId: string,
  userIds: string[],
  collaborationType: 'viewer' | 'contributor' | 'reviewer' = 'viewer'
): Promise<boolean> {
  try {
    // Add collaborators
    const collaborators = userIds.map(userId => ({
      task_id: taskId,
      user_id: userId,
      collaboration_type: collaborationType,
      can_view: true,
      can_edit: collaborationType === 'contributor',
      can_comment: true,
      can_complete: false
    }))

    const { error } = await adminSupabase
      .from('system_task_collaborators')
      .upsert(collaborators, { onConflict: 'task_id,user_id' })

    if (error) {
      console.error('Error sharing task:', error)
      return false
    }

    // Update task shared status
    await adminSupabase
      .from('system_tasks')
      .update({ is_shared: true, shared_with: userIds })
      .eq('task_id', taskId)

    return true
  } catch (error) {
    console.error('Error sharing task:', error)
    return false
  }
}

/**
 * Create reminder for a task
 */
export async function createTaskReminder(
  taskId: string,
  userId: string,
  reminderAt: string,
  reminderType: 'due_date' | 'start_date' | 'custom' = 'custom',
  reminderMessage?: string
): Promise<boolean> {
  try {
    const { error } = await adminSupabase
      .from('system_task_reminders')
      .insert({
        task_id: taskId,
        user_id: userId,
        reminder_type: reminderType,
        reminder_message: reminderMessage,
        reminder_at: reminderAt,
        send_email: true,
        send_in_app: true,
        send_team_chat: true
      })

    if (error) {
      console.error('Error creating reminder:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error creating reminder:', error)
    return false
  }
}

/**
 * Get tasks for a user
 */
export async function getUserTasks(
  userId: string,
  status?: string,
  priority?: string
): Promise<Task[]> {
  try {
    let query = adminSupabase
      .from('system_tasks')
      .select('*')
      .or(`assigned_to.eq.${userId},shared_with.cs.{${userId}}`)

    if (status) {
      query = query.eq('status', status)
    }

    if (priority) {
      query = query.eq('priority', priority)
    }

    const { data, error } = await query.order('due_date', { ascending: true, nullsLast: true })

    if (error || !data) {
      return []
    }

    return data.map(mapTaskFromDb)
  } catch (error) {
    console.error('Error getting user tasks:', error)
    return []
  }
}

/**
 * Map database task to Task interface
 */
function mapTaskFromDb(data: any): Task {
  return {
    taskId: data.task_id,
    taskTitle: data.task_title,
    taskDescription: data.task_description,
    taskType: data.task_type,
    assignedTo: data.assigned_to,
    assignedBy: data.assigned_by,
    requiredRole: data.required_role,
    requiredSkills: data.required_skills || [],
    estimatedHours: data.estimated_hours ? parseFloat(data.estimated_hours) : undefined,
    allocatedHours: data.allocated_hours ? parseFloat(data.allocated_hours) : undefined,
    actualHours: parseFloat(data.actual_hours) || 0,
    timeRemaining: data.time_remaining ? parseFloat(data.time_remaining) : undefined,
    priority: data.priority,
    status: data.status,
    dueDate: data.due_date,
    dueDatetime: data.due_datetime,
    startDate: data.start_date,
    completionDate: data.completion_date,
    startedAt: data.started_at,
    completedAt: data.completed_at,
    lastActivityAt: data.last_activity_at,
    isShared: data.is_shared,
    sharedWith: data.shared_with || [],
    relatedModule: data.related_module,
    relatedRecordId: data.related_record_id,
    relatedRecordType: data.related_record_type,
    dependsOnTaskId: data.depends_on_task_id,
    blocksTaskId: data.blocks_task_id,
    tags: data.tags || [],
    category: data.category,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  }
}

