/**
 * Task Monitoring Agent
 * 
 * Monitors tasks and escalates those that need attention:
 * - Overdue tasks
 * - At-risk tasks (approaching deadline)
 * - Tasks with no activity
 * - Tasks exceeding time allocation
 * - Blocked tasks
 * 
 * Similar to security monitoring agent - runs continuously
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface TaskMonitoringRule {
  ruleId: string
  ruleName: string
  ruleType: 'overdue' | 'at_risk' | 'no_activity' | 'time_exceeded' | 'blocked'
  conditionJson: any
  actionType: 'escalate' | 'notify' | 'reassign' | 'remind'
  escalationLevel: number
  escalateToRole?: string
  escalateToUserId?: string
  checkIntervalMinutes: number
  gracePeriodMinutes: number
  isActive: boolean
  appliesToModules?: string[]
}

export interface TaskEscalation {
  taskId: string
  escalationReason: string
  escalationLevel: number
  escalatedFrom?: string
  escalatedTo?: string
  escalatedBy: string
  escalatedByType: 'system' | 'user' | 'manager'
}

/**
 * Main monitoring function - checks all tasks against rules
 * Should be run periodically (cron job)
 */
export async function monitorTasks(): Promise<void> {
  try {
    console.log('[Task Monitoring Agent] Starting task monitoring...')

    // Get all active monitoring rules
    const { data: rules, error: rulesError } = await adminSupabase
      .from('system_task_monitoring_rules')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: false })

    if (rulesError || !rules) {
      console.error('Error fetching monitoring rules:', rulesError)
      return
    }

    console.log(`[Task Monitoring Agent] Found ${rules.length} active rules`)

    // Process each rule
    for (const rule of rules) {
      await processMonitoringRule(rule)
    }

    console.log('[Task Monitoring Agent] Task monitoring complete')
  } catch (error) {
    console.error('[Task Monitoring Agent] Error monitoring tasks:', error)
  }
}

/**
 * Process a single monitoring rule
 */
async function processMonitoringRule(rule: any): Promise<void> {
  try {
    const ruleType = rule.rule_type
    const conditions = rule.condition_json

    // Get tasks matching this rule's conditions
    const tasks = await getTasksMatchingRule(ruleType, conditions, rule.applies_to_modules)

    console.log(`[Task Monitoring Agent] Rule "${rule.rule_name}": Found ${tasks.length} matching tasks`)

    // Process each task
    for (const task of tasks) {
      // Check if action was already taken recently (respect grace period)
      const lastAction = await getLastActionForTask(task.task_id, rule.rule_type)
      if (lastAction) {
        const minutesSinceLastAction = (Date.now() - new Date(lastAction.created_at).getTime()) / (1000 * 60)
        if (minutesSinceLastAction < rule.grace_period_minutes) {
          continue // Skip, too soon
        }
      }

      // Execute action
      await executeRuleAction(task, rule)
    }
  } catch (error) {
    console.error(`[Task Monitoring Agent] Error processing rule ${rule.rule_name}:`, error)
  }
}

/**
 * Get tasks matching a rule's conditions
 */
async function getTasksMatchingRule(
  ruleType: string,
  conditions: any,
  appliesToModules?: string[]
): Promise<any[]> {
  let query = adminSupabase
    .from('system_tasks')
    .select('*')
    .in('status', ['pending', 'assigned', 'in_progress', 'blocked'])

  // Filter by module if specified
  if (appliesToModules && appliesToModules.length > 0) {
    query = query.in('related_module', appliesToModules)
  }

  switch (ruleType) {
    case 'overdue':
      // Tasks past due date
      const daysOverdue = conditions.days_overdue || 0
      const overdueDate = new Date()
      overdueDate.setDate(overdueDate.getDate() - daysOverdue)
      query = query.lte('due_date', overdueDate.toISOString().split('T')[0])
      break

    case 'at_risk':
      // Tasks approaching deadline with low progress
      const daysUntilDue = conditions.days_until_due || 1
      const riskDate = new Date()
      riskDate.setDate(riskDate.getDate() + daysUntilDue)
      query = query.lte('due_date', riskDate.toISOString().split('T')[0])
      // Note: Progress check would need to be done in application logic
      break

    case 'no_activity':
      // Tasks with no activity for X hours
      const hoursNoActivity = conditions.hours_no_activity || 24
      const activityThreshold = new Date()
      activityThreshold.setHours(activityThreshold.getHours() - hoursNoActivity)
      query = query.or(`last_activity_at.is.null,last_activity_at.lt.${activityThreshold.toISOString()}`)
      break

    case 'time_exceeded':
      // Tasks exceeding allocated time
      const timeExceededPercent = conditions.time_exceeded_percentage || 20
      query = query.not('allocated_hours', 'is', null)
      // Note: Actual time comparison would need to be done in application logic
      break

    case 'blocked':
      // Blocked tasks for X hours
      const hoursBlocked = conditions.hours_blocked || 4
      const blockedThreshold = new Date()
      blockedThreshold.setHours(blockedThreshold.getHours() - hoursBlocked)
      query = query
        .eq('status', 'blocked')
        .or(`updated_at.is.null,updated_at.lt.${blockedThreshold.toISOString()}`)
      break
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching tasks:', error)
    return []
  }

  return data || []
}

/**
 * Execute action for a task based on rule
 */
async function executeRuleAction(task: any, rule: any): Promise<void> {
  try {
    const actionType = rule.action_type

    switch (actionType) {
      case 'escalate':
        await escalateTask(task, rule)
        break

      case 'notify':
        await notifyAboutTask(task, rule)
        break

      case 'reassign':
        await reassignTask(task, rule)
        break

      case 'remind':
        await remindAboutTask(task, rule)
        break
    }
  } catch (error) {
    console.error(`[Task Monitoring Agent] Error executing action for task ${task.task_id}:`, error)
  }
}

/**
 * Escalate a task
 */
async function escalateTask(task: any, rule: any): Promise<void> {
  try {
    // Find who to escalate to
    let escalateTo: string | undefined

    if (rule.escalate_to_user_id) {
      escalateTo = rule.escalate_to_user_id
    } else if (rule.escalate_to_role) {
      // Find user with the role (manager, team lead, etc.)
      const { data: users } = await adminSupabase
        .from('system_admin_users')
        .select('admin_id')
        .eq('role', rule.escalate_to_role)
        .limit(1)

      if (users && users.length > 0) {
        escalateTo = users[0].admin_id
      }
    }

    if (!escalateTo) {
      console.warn(`[Task Monitoring Agent] No one to escalate task ${task.task_id} to`)
      return
    }

    // Check if already escalated
    const { data: existingEscalation } = await adminSupabase
      .from('system_task_escalations')
      .select('*')
      .eq('task_id', task.task_id)
      .eq('status', 'active')
      .single()

    if (existingEscalation) {
      // Update escalation level
      await adminSupabase
        .from('system_task_escalations')
        .update({
          escalation_level: existingEscalation.escalation_level + 1,
          escalated_to: escalateTo,
          escalated_at: new Date().toISOString()
        })
        .eq('escalation_id', existingEscalation.escalation_id)
    } else {
      // Create new escalation
      await adminSupabase
        .from('system_task_escalations')
        .insert({
          task_id: task.task_id,
          escalation_reason: getEscalationReason(rule.rule_type, task),
          escalation_level: rule.escalation_level || 1,
          escalated_from: task.assigned_to,
          escalated_to: escalateTo,
          escalated_by_type: 'system',
          status: 'active'
        })
    }

    // Update task status
    await adminSupabase
      .from('system_tasks')
      .update({
        status: 'escalated',
        assigned_to: escalateTo,
        updated_at: new Date().toISOString()
      })
      .eq('task_id', task.task_id)

    console.log(`[Task Monitoring Agent] Escalated task ${task.task_id} to ${escalateTo}`)

    // Send notification
    await sendEscalationNotification(task, escalateTo, rule)
  } catch (error) {
    console.error('[Task Monitoring Agent] Error escalating task:', error)
  }
}

/**
 * Notify about a task
 */
async function notifyAboutTask(task: any, rule: any): Promise<void> {
  try {
    // Create notification
    await adminSupabase
      .from('system_notifications')
      .insert({
        user_id: task.assigned_to,
        notification_type: 'task_alert',
        title: `Task Alert: ${task.task_title}`,
        message: getNotificationMessage(rule.rule_type, task),
        priority: task.priority === 'urgent' || task.priority === 'critical' ? 'high' : 'medium',
        related_module: 'task_management',
        related_record_id: task.task_id
      })

    console.log(`[Task Monitoring Agent] Sent notification for task ${task.task_id}`)
  } catch (error) {
    console.error('[Task Monitoring Agent] Error sending notification:', error)
  }
}

/**
 * Reassign a task
 */
async function reassignTask(task: any, rule: any): Promise<void> {
  // Similar to escalate, but reassign to different user
  // Implementation similar to escalateTask
  console.log(`[Task Monitoring Agent] Reassigning task ${task.task_id}`)
}

/**
 * Remind about a task
 */
async function remindAboutTask(task: any, rule: any): Promise<void> {
  try {
    // Create reminder
    await adminSupabase
      .from('system_task_reminders')
      .insert({
        task_id: task.task_id,
        user_id: task.assigned_to,
        reminder_type: 'custom',
        reminder_message: `Reminder: ${task.task_title} needs attention`,
        reminder_at: new Date().toISOString(),
        send_email: true,
        send_in_app: true,
        send_team_chat: true
      })

    console.log(`[Task Monitoring Agent] Created reminder for task ${task.task_id}`)
  } catch (error) {
    console.error('[Task Monitoring Agent] Error creating reminder:', error)
  }
}

/**
 * Get escalation reason
 */
function getEscalationReason(ruleType: string, task: any): string {
  switch (ruleType) {
    case 'overdue':
      return `Task is overdue (due: ${task.due_date})`
    case 'at_risk':
      return `Task is at risk (due: ${task.due_date})`
    case 'no_activity':
      return 'No activity for extended period'
    case 'time_exceeded':
      return 'Task exceeded allocated time'
    case 'blocked':
      return 'Task has been blocked for extended period'
    default:
      return 'Task requires attention'
  }
}

/**
 * Get notification message
 */
function getNotificationMessage(ruleType: string, task: any): string {
  switch (ruleType) {
    case 'overdue':
      return `Task "${task.task_title}" is overdue. Please update status or complete.`
    case 'at_risk':
      return `Task "${task.task_title}" is at risk. Due date approaching.`
    case 'no_activity':
      return `Task "${task.task_title}" has no recent activity. Please update.`
    case 'time_exceeded':
      return `Task "${task.task_title}" has exceeded allocated time.`
    case 'blocked':
      return `Task "${task.task_title}" has been blocked. Please resolve blocker.`
    default:
      return `Task "${task.task_title}" requires attention.`
  }
}

/**
 * Send escalation notification
 */
async function sendEscalationNotification(task: any, escalateTo: string, rule: any): Promise<void> {
  try {
    await adminSupabase
      .from('system_notifications')
      .insert({
        user_id: escalateTo,
        notification_type: 'task_escalation',
        title: `Task Escalated: ${task.task_title}`,
        message: `Task "${task.task_title}" has been escalated to you. Reason: ${getEscalationReason(rule.rule_type, task)}`,
        priority: 'high',
        related_module: 'task_management',
        related_record_id: task.task_id
      })
  } catch (error) {
    console.error('[Task Monitoring Agent] Error sending escalation notification:', error)
  }
}

/**
 * Get last action for a task
 */
async function getLastActionForTask(taskId: string, ruleType: string): Promise<any | null> {
  const { data } = await adminSupabase
    .from('system_task_escalations')
    .select('*')
    .eq('task_id', taskId)
    .eq('escalation_reason', ruleType)
    .order('escalated_at', { ascending: false })
    .limit(1)
    .single()

  return data
}

