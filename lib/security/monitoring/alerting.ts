/**
 * Security Alerting System
 * 
 * Deterministic security alerting
 * NOT LLM-powered - Rule-based alerting
 */

import { adminSupabase } from '@/lib/supabaseClient'
import { calculateThreatScore, detectAnomalies } from './threatDetection'

export interface SecurityAlert {
  alertId: string
  alertType: 'threat' | 'anomaly' | 'rate_limit' | 'violation' | 'critical'
  severity: 'low' | 'medium' | 'high' | 'critical'
  title: string
  message: string
  userId?: string
  tenantId?: string
  endpoint?: string
  metadata?: Record<string, any>
  createdAt: string
}

/**
 * Create and send security alert
 */
export async function createSecurityAlert(
  alert: {
    alertType: 'threat' | 'anomaly' | 'rate_limit' | 'violation' | 'critical'
    severity: 'low' | 'medium' | 'high' | 'critical'
    title: string
    message: string
    userId?: string
    tenantId?: string
    endpoint?: string
    metadata?: Record<string, any>
  }
): Promise<string | null> {
  try {
    // Create alert record
    const { data, error } = await adminSupabase
      .from('system_notifications')
      .insert({
        user_id: alert.userId || null,
        notification_type: 'security_alert',
        title: alert.title,
        message: alert.message,
        priority: alert.severity === 'critical' ? 'critical' : 
                 alert.severity === 'high' ? 'high' : 'medium',
        related_module: 'security',
        related_record_id: alert.endpoint,
        metadata: {
          alertType: alert.alertType,
          severity: alert.severity,
          ...alert.metadata
        }
      })
      .select('notification_id')
      .single()

    if (error) {
      console.error('[Security Alerting] Error creating alert:', error)
      return null
    }

    // Send via team chat if critical/high
    if (alert.severity === 'critical' || alert.severity === 'high') {
      await sendTeamChatAlert(alert)
    }

    return data?.notification_id || null
  } catch (error) {
    console.error('[Security Alerting] Error creating alert:', error)
    return null
  }
}

/**
 * Send alert via team chat
 */
async function sendTeamChatAlert(alert: {
  alertType: string
  severity: string
  title: string
  message: string
  userId?: string
  tenantId?: string
  endpoint?: string
}): Promise<void> {
  try {
    // Find security/admin channel
    const { data: channel } = await adminSupabase
      .from('support_team_channels')
      .select('channel_id')
      .eq('channel_type', 'security')
      .eq('is_active', true)
      .limit(1)
      .single()

    if (!channel) {
      // Create security channel if it doesn't exist
      const { data: newChannel } = await adminSupabase
        .from('support_team_channels')
        .insert({
          channel_name: 'Security Alerts',
          channel_type: 'security',
          description: 'Security alerts and threat notifications',
          is_active: true
        })
        .select('channel_id')
        .single()

      if (newChannel) {
        await adminSupabase
          .from('support_channel_messages')
          .insert({
            channel_id: newChannel.channel_id,
            user_id: null, // System message
            message_text: `🚨 **${alert.title}**\n\n${alert.message}\n\nSeverity: ${alert.severity.toUpperCase()}`,
            message_type: 'system'
          })
      }
    } else {
      await adminSupabase
        .from('support_channel_messages')
        .insert({
          channel_id: channel.channel_id,
          user_id: null, // System message
          message_text: `🚨 **${alert.title}**\n\n${alert.message}\n\nSeverity: ${alert.severity.toUpperCase()}`,
          message_type: 'system'
        })
    }
  } catch (error) {
    console.error('[Security Alerting] Error sending team chat alert:', error)
  }
}

/**
 * Check and alert on threat score
 */
export async function checkAndAlertThreatScore(
  userId: string,
  tenantId: string,
  endpoint: string,
  threatScore: number,
  threatLevel: 'low' | 'medium' | 'high' | 'critical'
): Promise<void> {
  // Only alert on high/critical threats
  if (threatLevel === 'high' || threatLevel === 'critical') {
    await createSecurityAlert({
      alertType: 'threat',
      severity: threatLevel,
      title: `High Threat Score Detected: ${threatScore.toFixed(1)}`,
      message: `User ${userId} has a ${threatLevel} threat score (${threatScore.toFixed(1)}/100) on endpoint ${endpoint}`,
      userId,
      tenantId,
      endpoint,
      metadata: {
        threatScore,
        threatLevel
      }
    })
  }
}

/**
 * Check and alert on anomalies
 */
export async function checkAndAlertAnomalies(
  userId: string,
  tenantId: string,
  endpoint: string,
  anomalies: Array<{ type: string; severity: string; description: string }>
): Promise<void> {
  const highSeverityAnomalies = anomalies.filter(a => a.severity === 'high')
  const mediumSeverityAnomalies = anomalies.filter(a => a.severity === 'medium')

  if (highSeverityAnomalies.length > 0) {
    await createSecurityAlert({
      alertType: 'anomaly',
      severity: 'high',
      title: `Anomalous Behavior Detected`,
      message: `User ${userId} showing ${highSeverityAnomalies.length} high-severity anomalies: ${highSeverityAnomalies.map(a => a.description).join(', ')}`,
      userId,
      tenantId,
      endpoint,
      metadata: {
        anomalies: highSeverityAnomalies
      }
    })
  } else if (mediumSeverityAnomalies.length >= 3) {
    await createSecurityAlert({
      alertType: 'anomaly',
      severity: 'medium',
      title: `Multiple Anomalies Detected`,
      message: `User ${userId} showing ${mediumSeverityAnomalies.length} medium-severity anomalies`,
      userId,
      tenantId,
      endpoint,
      metadata: {
        anomalies: mediumSeverityAnomalies
      }
    })
  }
}

/**
 * Alert on rate limit violations
 */
export async function alertRateLimitViolation(
  userId: string,
  tenantId: string,
  endpoint: string,
  violationCount: number
): Promise<void> {
  if (violationCount >= 5) {
    await createSecurityAlert({
      alertType: 'rate_limit',
      severity: 'high',
      title: `Excessive Rate Limit Violations`,
      message: `User ${userId} has ${violationCount} rate limit violations on endpoint ${endpoint}`,
      userId,
      tenantId,
      endpoint,
      metadata: {
        violationCount
      }
    })
  }
}

