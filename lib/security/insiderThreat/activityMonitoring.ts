/**
 * Activity Monitoring for Insider Threat Detection
 * 
 * Tracks all user activities for anomaly detection
 * NOT LLM-powered - deterministic pattern matching
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface ActivityLog {
  userId: string
  userEmail?: string
  userRole?: string
  actionType: string
  resourceType: string
  resourceId?: string
  tenantId?: string
  endpoint?: string
  ipAddress?: string
  userAgent?: string
  requestMethod?: string
  requestPath?: string
  requestParams?: Record<string, any>
  responseStatus?: number
  dataAccessed?: Record<string, any>
  dataModified?: Record<string, any>
  sensitiveDataAccessed?: boolean
  piiAccessed?: boolean
  phiAccessed?: boolean
  billingDataAccessed?: boolean
  exportPerformed?: boolean
  downloadPerformed?: boolean
  copyPerformed?: boolean
  sessionId?: string
}

/**
 * Log user activity
 */
export async function logActivity(activity: ActivityLog): Promise<string | null> {
  try {
    const { data, error } = await adminSupabase
      .from('security_user_activity_logs')
      .insert({
        user_id: activity.userId,
        user_email: activity.userEmail,
        user_role: activity.userRole,
        action_type: activity.actionType,
        resource_type: activity.resourceType,
        resource_id: activity.resourceId,
        tenant_id: activity.tenantId,
        endpoint: activity.endpoint,
        ip_address: activity.ipAddress,
        user_agent: activity.userAgent,
        request_method: activity.requestMethod,
        request_path: activity.requestPath,
        request_params: activity.requestParams || {},
        response_status: activity.responseStatus,
        data_accessed: activity.dataAccessed || {},
        data_modified: activity.dataModified || {},
        sensitive_data_accessed: activity.sensitiveDataAccessed || false,
        pii_accessed: activity.piiAccessed || false,
        phi_accessed: activity.phiAccessed || false,
        billing_data_accessed: activity.billingDataAccessed || false,
        export_performed: activity.exportPerformed || false,
        download_performed: activity.downloadPerformed || false,
        copy_performed: activity.copyPerformed || false,
        session_id: activity.sessionId
      })
      .select('activity_id')
      .single()

    if (error) {
      console.error('Error logging activity:', error)
      return null
    }

    return data?.activity_id || null
  } catch (error) {
    console.error('Error in logActivity:', error)
    return null
  }
}

/**
 * Detect anomalies in user activity
 */
export async function detectAnomalies(userId: string, hours: number = 24): Promise<{
  anomalies: any[]
  severity: 'low' | 'medium' | 'high' | 'critical'
}> {
  const anomalies: any[] = []
  let maxSeverity: 'low' | 'medium' | 'high' | 'critical' = 'low'

  try {
    // Get user activities in last N hours
    const since = new Date()
    since.setHours(since.getHours() - hours)

    const { data: activities, error } = await adminSupabase
      .from('security_user_activity_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: false })

    if (error || !activities || activities.length === 0) {
      return { anomalies: [], severity: 'low' }
    }

    // 1. Check for bulk data access
    const bulkAccess = detectBulkAccess(activities)
    if (bulkAccess.detected) {
      anomalies.push(bulkAccess)
      if (getSeverityPriority(bulkAccess.severity) > getSeverityPriority(maxSeverity)) {
        maxSeverity = bulkAccess.severity
      }
    }

    // 2. Check for after-hours access
    const afterHours = detectAfterHoursAccess(activities)
    if (afterHours.detected) {
      anomalies.push(afterHours)
      if (getSeverityPriority(afterHours.severity) > getSeverityPriority(maxSeverity)) {
        maxSeverity = afterHours.severity
      }
    }

    // 3. Check for excessive exports
    const excessiveExports = detectExcessiveExports(activities)
    if (excessiveExports.detected) {
      anomalies.push(excessiveExports)
      if (getSeverityPriority(excessiveExports.severity) > getSeverityPriority(maxSeverity)) {
        maxSeverity = excessiveExports.severity
      }
    }

    // 4. Check for unusual tenant access
    const unusualTenant = detectUnusualTenantAccess(activities)
    if (unusualTenant.detected) {
      anomalies.push(unusualTenant)
      if (getSeverityPriority(unusualTenant.severity) > getSeverityPriority(maxSeverity)) {
        maxSeverity = unusualTenant.severity
      }
    }

    // 5. Check for rapid succession actions
    const rapidActions = detectRapidActions(activities)
    if (rapidActions.detected) {
      anomalies.push(rapidActions)
      if (getSeverityPriority(rapidActions.severity) > getSeverityPriority(maxSeverity)) {
        maxSeverity = rapidActions.severity
      }
    }

    // 6. Check for unusual IP
    const unusualIP = detectUnusualIP(activities)
    if (unusualIP.detected) {
      anomalies.push(unusualIP)
      if (getSeverityPriority(unusualIP.severity) > getSeverityPriority(maxSeverity)) {
        maxSeverity = unusualIP.severity
      }
    }

    // Log anomalies to database
    for (const anomaly of anomalies) {
      await logAnomaly(userId, anomaly)
    }

    return { anomalies, severity: maxSeverity }
  } catch (error) {
    console.error('Error detecting anomalies:', error)
    return { anomalies: [], severity: 'low' }
  }
}

/**
 * Detect bulk data access
 */
function detectBulkAccess(activities: any[]): any {
  const bulkThreshold = 1000 // records
  const bulkActions = activities.filter(a => 
    a.action_type === 'view' || a.action_type === 'search' || a.action_type === 'export'
  )

  const totalRecords = bulkActions.reduce((sum, a) => {
    const recordCount = a.data_accessed?.record_count || 0
    return sum + recordCount
  }, 0)

  if (totalRecords > bulkThreshold) {
    return {
      detected: true,
      type: 'bulk_data_access',
      severity: totalRecords > 10000 ? 'critical' : totalRecords > 5000 ? 'high' : 'medium',
      description: `Bulk data access detected: ${totalRecords} records accessed`,
      pattern: { totalRecords, threshold: bulkThreshold }
    }
  }

  return { detected: false }
}

/**
 * Detect after-hours access
 */
function detectAfterHoursAccess(activities: any[]): any {
  const afterHoursActivities = activities.filter(a => {
    const hour = new Date(a.created_at).getHours()
    return hour < 6 || hour > 22 // Outside 6 AM - 10 PM
  })

  if (afterHoursActivities.length > 10) {
    return {
      detected: true,
      type: 'after_hours_access',
      severity: afterHoursActivities.length > 50 ? 'high' : 'medium',
      description: `After-hours access detected: ${afterHoursActivities.length} activities outside business hours`,
      pattern: { count: afterHoursActivities.length }
    }
  }

  return { detected: false }
}

/**
 * Detect excessive exports
 */
function detectExcessiveExports(activities: any[]): any {
  const exports = activities.filter(a => a.export_performed === true)
  
  if (exports.length > 20) {
    return {
      detected: true,
      type: 'excessive_exports',
      severity: exports.length > 50 ? 'critical' : exports.length > 30 ? 'high' : 'medium',
      description: `Excessive exports detected: ${exports.length} exports in period`,
      pattern: { count: exports.length, threshold: 20 }
    }
  }

  return { detected: false }
}

/**
 * Detect unusual tenant access
 */
function detectUnusualTenantAccess(activities: any[]): any {
  const tenantCounts: Record<string, number> = {}
  
  activities.forEach(a => {
    if (a.tenant_id) {
      tenantCounts[a.tenant_id] = (tenantCounts[a.tenant_id] || 0) + 1
    }
  })

  const uniqueTenants = Object.keys(tenantCounts).length
  
  // If accessing many different tenants, might be suspicious
  if (uniqueTenants > 20) {
    return {
      detected: true,
      type: 'unusual_tenant_access',
      severity: uniqueTenants > 50 ? 'high' : 'medium',
      description: `Unusual tenant access: ${uniqueTenants} different tenants accessed`,
      pattern: { uniqueTenants, threshold: 20 }
    }
  }

  return { detected: false }
}

/**
 * Detect rapid succession actions
 */
function detectRapidActions(activities: any[]): any {
  // Check for actions within very short time windows
  let rapidCount = 0
  for (let i = 1; i < activities.length; i++) {
    const timeDiff = new Date(activities[i].created_at).getTime() - new Date(activities[i-1].created_at).getTime()
    if (timeDiff < 1000) { // Less than 1 second
      rapidCount++
    }
  }

  if (rapidCount > 10) {
    return {
      detected: true,
      type: 'rapid_succession_actions',
      severity: rapidCount > 50 ? 'high' : 'medium',
      description: `Rapid succession actions detected: ${rapidCount} actions within 1 second`,
      pattern: { rapidCount, threshold: 10 }
    }
  }

  return { detected: false }
}

/**
 * Detect unusual IP
 */
function detectUnusualIP(activities: any[]): any {
  const ipCounts: Record<string, number> = {}
  
  activities.forEach(a => {
    if (a.ip_address) {
      ipCounts[a.ip_address] = (ipCounts[a.ip_address] || 0) + 1
    }
  })

  const uniqueIPs = Object.keys(ipCounts).length
  
  // If using many different IPs, might be suspicious
  if (uniqueIPs > 5) {
    return {
      detected: true,
      type: 'unusual_ip',
      severity: uniqueIPs > 10 ? 'high' : 'medium',
      description: `Unusual IP usage: ${uniqueIPs} different IP addresses`,
      pattern: { uniqueIPs, threshold: 5 }
    }
  }

  return { detected: false }
}

/**
 * Log anomaly to database
 */
async function logAnomaly(userId: string, anomaly: any): Promise<void> {
  try {
    await adminSupabase
      .from('security_anomaly_events')
      .insert({
        user_id: userId,
        anomaly_type: anomaly.type,
        anomaly_severity: anomaly.severity,
        description: anomaly.description,
        detected_pattern: anomaly.pattern,
        flagged: anomaly.severity === 'critical' || anomaly.severity === 'high'
      })
  } catch (error) {
    console.error('Error logging anomaly:', error)
  }
}

/**
 * Get severity priority
 */
function getSeverityPriority(severity: string): number {
  switch (severity) {
    case 'critical': return 4
    case 'high': return 3
    case 'medium': return 2
    case 'low': return 1
    default: return 0
  }
}

