/**
 * Onboarding Task Integration
 * 
 * Automatically creates tasks from onboarding workflows
 */

import { autoAssignTask, createTask } from '../taskManager'

/**
 * Create tasks from onboarding template
 */
export async function createTasksFromOnboarding(
  tenantId: string,
  onboardingTemplateId: string,
  assignedTo?: string
): Promise<string[]> {
  try {
    // Get onboarding template tasks
    const { adminSupabase } = await import('@/lib/supabaseClient')
    const { data: template, error } = await adminSupabase
      .from('sales_onboarding_templates')
      .select('*')
      .eq('template_id', onboardingTemplateId)
      .single()

    if (error || !template) {
      console.error('Error fetching onboarding template:', error)
      return []
    }

    // Get tasks for this template
    const { data: templateTasks, error: tasksError } = await adminSupabase
      .from('sales_onboarding_tasks')
      .select('*')
      .eq('template_id', onboardingTemplateId)
      .order('task_order', { ascending: true })

    if (tasksError || !templateTasks) {
      console.error('Error fetching onboarding tasks:', tasksError)
      return []
    }

    // Create tasks for each template task
    const taskIds: string[] = []
    for (const templateTask of templateTasks) {
      const task = await createTask({
        taskTitle: templateTask.task_name,
        taskDescription: templateTask.task_description,
        taskType: 'onboarding',
        assignedTo: assignedTo || '', // Will be auto-assigned if not provided
        requiredRole: 'onboarding',
        priority: templateTask.priority || 'medium',
        dueDate: getDueDateForOnboardingTask(templateTask),
        relatedModule: 'onboarding',
        relatedRecordId: tenantId,
        relatedRecordType: 'tenant',
        estimatedHours: templateTask.estimated_hours,
        allocatedHours: templateTask.estimated_hours,
        tags: ['onboarding'],
        category: templateTask.task_category
      })

      if (task) {
        taskIds.push(task.taskId)
      }
    }

    return taskIds
  } catch (error) {
    console.error('Error creating tasks from onboarding:', error)
    return []
  }
}

/**
 * Get due date for onboarding task
 */
function getDueDateForOnboardingTask(templateTask: any): string {
  const days = templateTask.expected_duration_days || 3
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().split('T')[0]
}

