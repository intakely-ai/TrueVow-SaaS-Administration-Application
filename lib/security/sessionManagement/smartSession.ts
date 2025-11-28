/**
 * Smart Session Management
 * 
 * Manages sessions with intelligent extensions based on:
 * - Critical notifications
 * - Active work
 * - User role
 * - Recent activity
 * 
 * NOT LLM-powered - deterministic rule-based
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface SessionExtension {
  shouldExtend: boolean
  extensionTrigger?: string
  extensionDuration?: number
  reason?: string
}

export interface SessionWarning {
  timeUntilLogout: number // seconds
  extensionAvailable: boolean
  extensionDuration?: number
  message: string
}

/**
 * Get role-based timeout for user
 */
export async function getRoleBasedTimeout(userRole: string): Promise<number> {
  try {
    const { data: config } = await adminSupabase
      .from('system_idle_time_config')
      .select('role_based_timeouts')
      .eq('is_active', true)
      .single()

    if (!config?.role_based_timeouts) {
      return 14400 // Default 4 hours
    }

    const timeouts = config.role_based_timeouts as Record<string, number>
    return timeouts[userRole] || timeouts['admin'] || 14400
  } catch (error) {
    console.error('Error getting role-based timeout:', error)
    return 14400 // Default 4 hours
  }
}

/**
 * Check if session should be extended
 */
export async function checkSessionExtension(
  sessionId: string,
  userId: string,
  userRole: string
): Promise<SessionExtension> {
  try {
    const { data, error } = await adminSupabase.rpc('should_extend_session', {
      p_session_id: sessionId,
      p_user_id: userId,
      p_user_role: userRole
    })

    if (error || !data || data.length === 0) {
      return { shouldExtend: false }
    }

    const result = data[0]
    return {
      shouldExtend: result.should_extend,
      extensionTrigger: result.extension_trigger,
      extensionDuration: result.extension_duration,
      reason: result.reason
    }
  } catch (error) {
    console.error('Error checking session extension:', error)
    return { shouldExtend: false }
  }
}

/**
 * Extend session based on trigger
 */
export async function extendSession(
  sessionId: string,
  userId: string,
  trigger: 'critical_notification' | 'security_alert' | 'customer_escalation' | 'incoming_call' | 'active_ticket' | 'active_conversation' | 'scheduled_meeting' | 'recent_activity' | 'manual_extension',
  reason?: string
): Promise<string | null> {
  try {
    // Get extension rule
    const { data: rule } = await adminSupabase
      .from('system_session_extension_rules')
      .select('*')
      .eq('extension_trigger', trigger)
      .eq('is_active', true)
      .single()

    if (!rule) {
      return null
    }

    // Extend session using database function
    const { data, error } = await adminSupabase.rpc('extend_session', {
      p_session_id: sessionId,
      p_user_id: userId,
      p_extension_trigger: trigger,
      p_extension_duration_seconds: rule.extension_duration_seconds,
      p_reason: reason
    })

    if (error) {
      console.error('Error extending session:', error)
      return null
    }

    return data || null
  } catch (error) {
    console.error('Error in extendSession:', error)
    return null
  }
}

/**
 * Check if user should receive logout warning
 */
export async function checkLogoutWarning(
  sessionId: string,
  userId: string,
  userRole: string
): Promise<SessionWarning | null> {
  try {
    // Get session
    const { data: session } = await adminSupabase
      .from('system_time_tracking_sessions')
      .select('*')
      .eq('session_id', sessionId)
      .single()

    if (!session) {
      return null
    }

    // Get role-based timeout
    const timeout = await getRoleBasedTimeout(userRole)
    
    // Calculate time until logout
    const lastActivity = new Date(session.last_activity_at)
    const now = new Date()
    const idleSeconds = Math.floor((now.getTime() - lastActivity.getTime()) / 1000)
    const timeUntilLogout = timeout - idleSeconds

    // Warn 5 minutes before logout
    if (timeUntilLogout > 0 && timeUntilLogout <= 300) {
      // Check if extension is available
      const extension = await checkSessionExtension(sessionId, userId, userRole)
      
      return {
        timeUntilLogout,
        extensionAvailable: extension.shouldExtend,
        extensionDuration: extension.extensionDuration,
        message: extension.shouldExtend
          ? `You will be logged out in ${Math.floor(timeUntilLogout / 60)} minutes. ${extension.reason} - Session will be extended.`
          : `You will be logged out in ${Math.floor(timeUntilLogout / 60)} minutes due to inactivity.`
      }
    }

    return null
  } catch (error) {
    console.error('Error checking logout warning:', error)
    return null
  }
}

/**
 * Handle critical notification - extend session and notify
 */
export async function handleCriticalNotification(
  userId: string,
  notificationType: 'security_alert' | 'customer_escalation' | 'incoming_call',
  notificationData: {
    title: string
    message: string
    priority: 'high' | 'critical'
    relatedId?: string
  }
): Promise<void> {
  try {
    // Get active session
    const { data: session } = await adminSupabase
      .from('system_time_tracking_sessions')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('login_at', { ascending: false })
      .limit(1)
      .single()

    if (session) {
      // Extend session
      await extendSession(
        session.session_id,
        userId,
        notificationType === 'security_alert' ? 'security_alert' :
        notificationType === 'customer_escalation' ? 'customer_escalation' :
        'incoming_call',
        notificationData.message
      )
    }

    // Send notification via all enabled delivery methods
    const { data: deliveryMethods } = await adminSupabase
      .from('system_notification_delivery_methods')
      .select('*')
      .eq('user_id', userId)
      .eq('is_enabled', true)
      .or(`notification_type.eq.${notificationType},notification_type.eq.all`)

    // Send via each method
    for (const method of deliveryMethods || []) {
      if (method.delivery_method === 'team_chat') {
        // Deliver to internal team chat
        const { deliverNotificationToTeamChat } = await import('@/lib/notifications/delivery/teamChatDelivery')
        await deliverNotificationToTeamChat(userId, {
          notificationType: notificationType as any,
          title: notificationData.title,
          message: notificationData.message,
          priority: notificationData.priority,
          relatedId: notificationData.relatedId
        })
      } else if (method.delivery_method === 'email') {
        // Send email (integrate with your email service)
        // TODO: Implement email delivery
      } else if (method.delivery_method === 'sms') {
        // Send SMS (integrate with your SMS service)
        // TODO: Implement SMS delivery
      }
      // Add other delivery methods as needed
    }
  } catch (error) {
    console.error('Error handling critical notification:', error)
  }
}

/**
 * Check if session should be logged out
 */
export async function shouldLogoutSession(
  sessionId: string,
  userId: string,
  userRole: string
): Promise<{
  shouldLogout: boolean
  reason?: string
  timeUntilLogout?: number
}> {
  try {
    // Get session
    const { data: session } = await adminSupabase
      .from('system_time_tracking_sessions')
      .select('*')
      .eq('session_id', sessionId)
      .single()

    if (!session || !session.is_active) {
      return { shouldLogout: false }
    }

    // Get role-based timeout
    const timeout = await getRoleBasedTimeout(userRole)
    
    // Calculate idle time
    const lastActivity = new Date(session.last_activity_at)
    const now = new Date()
    const idleSeconds = Math.floor((now.getTime() - lastActivity.getTime()) / 1000)

    // Check if should be extended
    const extension = await checkSessionExtension(sessionId, userId, userRole)
    if (extension.shouldExtend) {
      // Auto-extend
      await extendSession(sessionId, userId, extension.extensionTrigger as any, extension.reason)
      return {
        shouldLogout: false,
        reason: extension.reason
      }
    }

    // Check if exceeded timeout
    if (idleSeconds >= timeout) {
      return {
        shouldLogout: true,
        reason: `Inactive for ${Math.floor(idleSeconds / 60)} minutes (timeout: ${Math.floor(timeout / 60)} minutes)`,
        timeUntilLogout: 0
      }
    }

    return {
      shouldLogout: false,
      timeUntilLogout: timeout - idleSeconds
    }
  } catch (error) {
    console.error('Error checking if should logout:', error)
    return { shouldLogout: false }
  }
}

