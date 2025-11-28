/**
 * Customer Support Task Integration
 * 
 * Automatically creates tasks from support tickets
 */

import { autoAssignTask } from '../taskManager'

/**
 * Create task from support ticket
 */
export async function createTaskFromSupportTicket(
  ticketId: string,
  ticketTitle: string,
  ticketDescription: string,
  priority: 'low' | 'medium' | 'high' | 'urgent' | 'critical',
  tenantId?: string
): Promise<string | null> {
  try {
    // Determine task type and required role based on ticket priority
    let requiredRole = 'support'
    let taskType = 'support_ticket'
    
    if (priority === 'urgent' || priority === 'critical') {
      requiredRole = 'manager' // Escalate to manager
    }

    // Auto-assign task
    const task = await autoAssignTask({
      taskTitle: `Support: ${ticketTitle}`,
      taskDescription: ticketDescription,
      taskType,
      requiredRole,
      priority,
      dueDate: getDueDateForPriority(priority),
      relatedModule: 'customer_support',
      relatedRecordId: ticketId,
      relatedRecordType: 'ticket',
      estimatedHours: getEstimatedHoursForPriority(priority)
    })

    if (!task) {
      console.error('Failed to create task from support ticket')
      return null
    }

    return task.taskId
  } catch (error) {
    console.error('Error creating task from support ticket:', error)
    return null
  }
}

/**
 * Get due date based on priority
 */
function getDueDateForPriority(priority: string): string {
  const days = {
    'critical': 1,
    'urgent': 2,
    'high': 3,
    'medium': 5,
    'low': 7
  }

  const date = new Date()
  date.setDate(date.getDate() + (days[priority as keyof typeof days] || 5))
  return date.toISOString().split('T')[0]
}

/**
 * Get estimated hours based on priority
 */
function getEstimatedHoursForPriority(priority: string): number {
  const hours = {
    'critical': 4,
    'urgent': 2,
    'high': 1,
    'medium': 0.5,
    'low': 0.25
  }

  return hours[priority as keyof typeof hours] || 1
}

