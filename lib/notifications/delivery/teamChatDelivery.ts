/**
 * Team Chat Notification Delivery
 * 
 * Delivers notifications to internal team chat channels
 * Uses existing support_team_channels system
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface TeamChatNotification {
  notificationType: 'security_alert' | 'customer_escalation' | 'incoming_call' | 'team_message' | 'system_alert'
  title: string
  message: string
  priority: 'low' | 'normal' | 'high' | 'critical'
  userId?: string
  relatedId?: string
  metadata?: Record<string, any>
}

/**
 * Deliver notification to team chat channel
 */
export async function deliverToTeamChat(
  channelId: string,
  notification: TeamChatNotification,
  userId?: string
): Promise<string | null> {
  try {
    // Format message with priority indicator
    const priorityEmoji = {
      critical: '🔴',
      high: '🟠',
      normal: '🟡',
      low: '🟢'
    }

    const formattedMessage = `${priorityEmoji[notification.priority]} **${notification.title}**\n\n${notification.message}`

    // Add metadata if provided
    let fullMessage = formattedMessage
    if (notification.metadata && Object.keys(notification.metadata).length > 0) {
      const metadataStr = Object.entries(notification.metadata)
        .map(([key, value]) => `**${key}:** ${value}`)
        .join('\n')
      fullMessage += `\n\n---\n${metadataStr}`
    }

    // Post message to channel
    const { data, error } = await adminSupabase
      .from('support_channel_messages')
      .insert({
        channel_id: channelId,
        user_id: userId || null,
        message_text: fullMessage,
        message_type: 'notification',
        metadata: {
          notification_type: notification.notificationType,
          priority: notification.priority,
          related_id: notification.relatedId
        }
      })
      .select('message_id')
      .single()

    if (error) {
      console.error('Error delivering notification to team chat:', error)
      return null
    }

    return data?.message_id || null
  } catch (error) {
    console.error('Error in deliverToTeamChat:', error)
    return null
  }
}

/**
 * Get or create notification channel for a notification type
 */
export async function getNotificationChannel(
  notificationType: string,
  createIfNotExists: boolean = true
): Promise<string | null> {
  try {
    // Look for existing notification channel
    const { data: existing } = await adminSupabase
      .from('support_team_channels')
      .select('channel_id')
      .eq('channel_type', 'notification')
      .eq('category', notificationType)
      .eq('is_archived', false)
      .is('deleted_at', null)
      .limit(1)
      .single()

    if (existing) {
      return existing.channel_id
    }

    if (!createIfNotExists) {
      return null
    }

    // Create notification channel
    const channelNames: Record<string, string> = {
      security_alert: '🔒 Security Alerts',
      customer_escalation: '🚨 Customer Escalations',
      incoming_call: '📞 Incoming Calls',
      team_message: '💬 Team Messages',
      system_alert: '⚠️ System Alerts'
    }

    const { data: newChannel, error } = await adminSupabase
      .from('support_team_channels')
      .insert({
        channel_name: channelNames[notificationType] || 'Notifications',
        channel_type: 'notification',
        category: notificationType,
        description: `Automated notifications for ${notificationType}`,
        is_private: false,
        is_archived: false
      })
      .select('channel_id')
      .single()

    if (error) {
      console.error('Error creating notification channel:', error)
      return null
    }

    return newChannel?.channel_id || null
  } catch (error) {
    console.error('Error in getNotificationChannel:', error)
    return null
  }
}

/**
 * Deliver notification to user's preferred team chat channels
 */
export async function deliverNotificationToTeamChat(
  userId: string,
  notification: TeamChatNotification
): Promise<{
  delivered: boolean
  channelIds: string[]
  messageIds: string[]
}> {
  try {
    // Get user's notification delivery preferences
    const { data: preferences } = await adminSupabase
      .from('system_notification_delivery_methods')
      .select('*')
      .eq('user_id', userId)
      .eq('delivery_method', 'team_chat')
      .eq('is_enabled', true)
      .or(`notification_type.eq.${notification.notificationType},notification_type.eq.all`)

    if (!preferences || preferences.length === 0) {
      return { delivered: false, channelIds: [], messageIds: [] }
    }

    const channelIds: string[] = []
    const messageIds: string[] = []

    for (const preference of preferences) {
      let targetChannelId = preference.team_chat_channel_id

      // If no specific channel, use default notification channel
      if (!targetChannelId) {
        targetChannelId = await getNotificationChannel(notification.notificationType) || undefined
      }

      if (targetChannelId) {
        const messageId = await deliverToTeamChat(targetChannelId, notification, userId)
        if (messageId) {
          channelIds.push(targetChannelId)
          messageIds.push(messageId)
        }
      }
    }

    return {
      delivered: messageIds.length > 0,
      channelIds,
      messageIds
    }
  } catch (error) {
    console.error('Error delivering notification to team chat:', error)
    return { delivered: false, channelIds: [], messageIds: [] }
  }
}

/**
 * Broadcast critical notification to all team members
 */
export async function broadcastCriticalNotification(
  notification: TeamChatNotification,
  targetRoles?: string[]
): Promise<{
  delivered: boolean
  channelIds: string[]
  messageIds: string[]
}> {
  try {
    // Get or create broadcast channel
    const channelId = await getNotificationChannel(notification.notificationType)

    if (!channelId) {
      return { delivered: false, channelIds: [], messageIds: [] }
    }

    // Get all active team members (or filter by role)
    let query = adminSupabase
      .from('system_admin_users')
      .select('admin_id, email, role')
      .eq('is_active', true)

    if (targetRoles && targetRoles.length > 0) {
      query = query.in('role', targetRoles)
    }

    const { data: teamMembers } = await query

    if (!teamMembers || teamMembers.length === 0) {
      return { delivered: false, channelIds: [], messageIds: [] }
    }

    // Post to channel (all members will see it)
    const messageId = await deliverToTeamChat(channelId, notification)

    // Also @mention relevant users if critical
    if (notification.priority === 'critical' && teamMembers.length <= 10) {
      // For small teams, mention everyone
      const mentions = teamMembers.map(m => `@${m.email.split('@')[0]}`).join(' ')
      const mentionedMessage = `${notification.message}\n\n${mentions}`

      await deliverToTeamChat(channelId, {
        ...notification,
        message: mentionedMessage
      })
    }

    return {
      delivered: !!messageId,
      channelIds: messageId ? [channelId] : [],
      messageIds: messageId ? [messageId] : []
    }
  } catch (error) {
    console.error('Error broadcasting critical notification:', error)
    return { delivered: false, channelIds: [], messageIds: [] }
  }
}

