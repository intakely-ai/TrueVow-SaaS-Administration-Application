/**
 * Outcome Tracking Notifications
 * 
 * Strong cadence notifications and alerts for outcome deadlines
 * - Deadline approaching (7 days, 3 days, 1 day)
 * - At risk (progress < 50% and time < 50% remaining)
 * - Overdue
 * - Milestone reached (50%, 100%)
 */

import { adminSupabase } from '@/lib/supabaseClient'
import { getAtRiskOutcomes, getUserOutcomes } from './outcomeTracking'

export interface OutcomeNotification {
  notificationId: string
  outcomeId: string
  userId: string
  notificationType: 'deadline_approaching' | 'at_risk' | 'overdue' | 'milestone_reached' | 'completed'
  notificationTitle: string
  notificationMessage: string
  alertLevel: 'info' | 'warning' | 'urgent' | 'critical'
  sentAt: string
  readAt?: string
  acknowledgedAt?: string
  sentViaEmail: boolean
  sentViaInApp: boolean
  sentViaSms: boolean
  sentViaTeamChat: boolean
}

/**
 * Check and send notifications for outcomes
 * Should be run periodically (cron job)
 */
export async function checkAndSendOutcomeNotifications(): Promise<void> {
  try {
    // Get all active outcomes
    const { data: outcomes, error } = await adminSupabase
      .from('system_outcome_tracking')
      .select('*')
      .in('status', ['not_started', 'in_progress', 'at_risk'])

    if (error || !outcomes) {
      console.error('Error fetching outcomes for notifications:', error)
      return
    }

    // Get notification rules
    const { data: rules, error: rulesError } = await adminSupabase
      .from('system_outcome_notification_rules')
      .select('*')
      .eq('is_active', true)

    if (rulesError || !rules) {
      console.error('Error fetching notification rules:', rulesError)
      return
    }

    // Process each outcome
    for (const outcome of outcomes) {
      await processOutcomeNotifications(outcome, rules)
    }
  } catch (error) {
    console.error('Error checking outcome notifications:', error)
  }
}

/**
 * Process notifications for a single outcome
 */
async function processOutcomeNotifications(outcome: any, rules: any[]): Promise<void> {
  const now = new Date()
  const deadline = outcome.deadline_at ? new Date(outcome.deadline_at) : new Date(outcome.window_end_date)
  const daysUntilDeadline = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  const progressPercentage = parseFloat(outcome.progress_percentage) || 0

  // Check each rule
  for (const rule of rules) {
    let shouldNotify = false
    let notificationType = rule.notification_type
    let alertLevel = rule.alert_level

    // Deadline approaching
    if (rule.notification_type === 'deadline_approaching' && rule.days_before_deadline) {
      if (daysUntilDeadline <= rule.days_before_deadline && daysUntilDeadline > 0) {
        shouldNotify = true
      }
    }

    // At risk
    if (rule.notification_type === 'at_risk') {
      const timeElapsed = (now.getTime() - new Date(outcome.window_start_date).getTime()) / 
                          (new Date(outcome.window_end_date).getTime() - new Date(outcome.window_start_date).getTime())
      if (progressPercentage < (rule.progress_threshold || 50) && 
          timeElapsed > (rule.time_remaining_threshold || 0.5)) {
        shouldNotify = true
      }
    }

    // Overdue
    if (rule.notification_type === 'overdue' && daysUntilDeadline < 0) {
      shouldNotify = true
      alertLevel = 'critical'
    }

    // Milestone reached
    if (rule.notification_type === 'milestone_reached' && rule.progress_threshold) {
      if (progressPercentage >= rule.progress_threshold && 
          progressPercentage < rule.progress_threshold + 5) { // Within 5% of threshold
        shouldNotify = true
      }
    }

    // Completed
    if (rule.notification_type === 'completed' && outcome.status === 'completed') {
      shouldNotify = true
    }

    if (shouldNotify) {
      // Check if notification already sent recently (respect frequency)
      const lastNotification = await getLastNotification(outcome.outcome_id, notificationType)
      if (lastNotification) {
        const hoursSinceLastNotification = (now.getTime() - new Date(lastNotification.sent_at).getTime()) / (1000 * 60 * 60)
        if (hoursSinceLastNotification < rule.frequency_hours) {
          continue // Skip, too soon
        }
      }

      // Check max notifications
      const notificationCount = await getNotificationCount(outcome.outcome_id, notificationType)
      if (notificationCount >= rule.max_notifications) {
        continue // Skip, max reached
      }

      // Send notification
      await sendOutcomeNotification(outcome, notificationType, alertLevel, rule)
    }
  }
}

/**
 * Send outcome notification
 */
async function sendOutcomeNotification(
  outcome: any,
  notificationType: string,
  alertLevel: string,
  rule: any
): Promise<void> {
  const title = getNotificationTitle(outcome, notificationType)
  const message = getNotificationMessage(outcome, notificationType)

  // Create notification record
  const { error } = await adminSupabase
    .from('system_outcome_notifications')
    .insert({
      outcome_id: outcome.outcome_id,
      user_id: outcome.user_id,
      notification_type: notificationType,
      notification_title: title,
      notification_message: message,
      alert_level: alertLevel,
      sent_via_email: rule.send_email,
      sent_via_in_app: rule.send_in_app,
      sent_via_sms: rule.send_sms,
      sent_via_team_chat: rule.send_team_chat
    })

  if (error) {
    console.error('Error creating notification:', error)
    return
  }

  // TODO: Actually send via email, SMS, team chat based on rule settings
  // This would integrate with your notification delivery system
}

/**
 * Get notification title
 */
function getNotificationTitle(outcome: any, notificationType: string): string {
  switch (notificationType) {
    case 'deadline_approaching':
      return `Deadline Approaching: ${outcome.outcome_title}`
    case 'at_risk':
      return `⚠️ At Risk: ${outcome.outcome_title}`
    case 'overdue':
      return `🚨 Overdue: ${outcome.outcome_title}`
    case 'milestone_reached':
      return `✅ Milestone Reached: ${outcome.outcome_title}`
    case 'completed':
      return `🎉 Completed: ${outcome.outcome_title}`
    default:
      return outcome.outcome_title
  }
}

/**
 * Get notification message
 */
function getNotificationMessage(outcome: any, notificationType: string): string {
  const progress = parseFloat(outcome.progress_percentage) || 0
  const daysRemaining = outcome.days_remaining || 0

  switch (notificationType) {
    case 'deadline_approaching':
      return `${outcome.outcome_title} deadline is approaching. ${daysRemaining} days remaining. Progress: ${progress.toFixed(0)}%`
    case 'at_risk':
      return `${outcome.outcome_title} is at risk. Progress: ${progress.toFixed(0)}%, Time remaining: ${daysRemaining} days`
    case 'overdue':
      return `${outcome.outcome_title} is overdue. Please update progress or extend deadline.`
    case 'milestone_reached':
      return `${outcome.outcome_title} reached ${progress.toFixed(0)}% progress milestone!`
    case 'completed':
      return `${outcome.outcome_title} has been completed! Great work!`
    default:
      return `${outcome.outcome_title} requires attention.`
  }
}

/**
 * Get last notification of a type
 */
async function getLastNotification(outcomeId: string, notificationType: string): Promise<any | null> {
  const { data, error } = await adminSupabase
    .from('system_outcome_notifications')
    .select('*')
    .eq('outcome_id', outcomeId)
    .eq('notification_type', notificationType)
    .order('sent_at', { ascending: false })
    .limit(1)
    .single()

  if (error || !data) {
    return null
  }

  return data
}

/**
 * Get notification count
 */
async function getNotificationCount(outcomeId: string, notificationType: string): Promise<number> {
  const { count, error } = await adminSupabase
    .from('system_outcome_notifications')
    .select('*', { count: 'exact', head: true })
    .eq('outcome_id', outcomeId)
    .eq('notification_type', notificationType)

  if (error) {
    return 0
  }

  return count || 0
}

/**
 * Get unread notifications for a user
 */
export async function getUnreadNotifications(userId: string): Promise<OutcomeNotification[]> {
  try {
    const { data, error } = await adminSupabase
      .from('system_outcome_notifications')
      .select('*')
      .eq('user_id', userId)
      .is('read_at', null)
      .order('sent_at', { ascending: false })

    if (error || !data) {
      return []
    }

    return data.map(mapNotificationFromDb)
  } catch (error) {
    console.error('Error getting unread notifications:', error)
    return []
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  try {
    await adminSupabase
      .from('system_outcome_notifications')
      .update({
        read_at: new Date().toISOString()
      })
      .eq('notification_id', notificationId)
  } catch (error) {
    console.error('Error marking notification as read:', error)
  }
}

/**
 * Map database notification to OutcomeNotification
 */
function mapNotificationFromDb(data: any): OutcomeNotification {
  return {
    notificationId: data.notification_id,
    outcomeId: data.outcome_id,
    userId: data.user_id,
    notificationType: data.notification_type,
    notificationTitle: data.notification_title,
    notificationMessage: data.notification_message,
    alertLevel: data.alert_level,
    sentAt: data.sent_at,
    readAt: data.read_at,
    acknowledgedAt: data.acknowledged_at,
    sentViaEmail: data.sent_via_email,
    sentViaInApp: data.sent_via_in_app,
    sentViaSms: data.sent_via_sms,
    sentViaTeamChat: data.sent_via_team_chat
  }
}

