/**
 * Employee Time Tracking
 * 
 * Tracks productive time vs idle time based on system activities
 * NOT LLM-powered - deterministic activity-based tracking
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface TimeTrackingSession {
  sessionId: string
  userId: string
  loginAt: Date
  lastActivityAt: Date
  totalActiveTime: number // seconds
  totalIdleTime: number // seconds
}

export interface ActivityRecord {
  userId: string
  activityType: string
  resourceType?: string
  tenantId?: string
  sessionId?: string
}

/**
 * Start time tracking session
 */
export async function startTimeTrackingSession(
  userId: string,
  userEmail?: string,
  userRole?: string,
  ipAddress?: string,
  userAgent?: string
): Promise<string | null> {
  try {
    // End any existing active sessions for this user
    await adminSupabase
      .from('system_time_tracking_sessions')
      .update({
        is_active: false,
        logout_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .eq('is_active', true)

    // Create new session
    const { data, error } = await adminSupabase
      .from('system_time_tracking_sessions')
      .insert({
        user_id: userId,
        user_email: userEmail,
        user_role: userRole,
        login_at: new Date().toISOString(),
        last_activity_at: new Date().toISOString(),
        ip_address: ipAddress,
        user_agent: userAgent
      })
      .select('session_id')
      .single()

    if (error) {
      console.error('Error starting time tracking session:', error)
      return null
    }

    return data?.session_id || null
  } catch (error) {
    console.error('Error in startTimeTrackingSession:', error)
    return null
  }
}

/**
 * Record activity for time tracking
 */
export async function recordActivity(activity: ActivityRecord): Promise<void> {
  try {
    // Get or create active session
    let sessionId = activity.sessionId

    if (!sessionId) {
      const { data: session } = await adminSupabase
        .from('system_time_tracking_sessions')
        .select('session_id')
        .eq('user_id', activity.userId)
        .eq('is_active', true)
        .order('login_at', { ascending: false })
        .limit(1)
        .single()

      sessionId = session?.session_id
    }

    if (!sessionId) {
      // No active session, create one
      sessionId = await startTimeTrackingSession(activity.userId) || undefined
      if (!sessionId) return
    }

    // Update session activity using database function
    await adminSupabase.rpc('update_session_activity', {
      p_session_id: sessionId,
      p_user_id: activity.userId,
      p_activity_type: activity.activityType,
      p_resource_type: activity.resourceType || null,
      p_tenant_id: activity.tenantId || null
    })

    // Also log to activity logs (for insider threat monitoring)
    await adminSupabase
      .from('security_user_activity_logs')
      .insert({
        user_id: activity.userId,
        action_type: activity.activityType,
        resource_type: activity.resourceType,
        tenant_id: activity.tenantId,
        session_id: sessionId
      })
  } catch (error) {
    console.error('Error recording activity:', error)
  }
}

/**
 * End time tracking session
 */
export async function endTimeTrackingSession(sessionId: string): Promise<void> {
  try {
    // Get session
    const { data: session } = await adminSupabase
      .from('system_time_tracking_sessions')
      .select('*')
      .eq('session_id', sessionId)
      .single()

    if (!session) return

    // End any open periods
    await adminSupabase
      .from('system_activity_time_periods')
      .update({ end_time: new Date().toISOString() })
      .eq('session_id', sessionId)
      .is('end_time', null)

    // Calculate final times
    const now = new Date()
    const lastActivity = new Date(session.last_activity_at)
    const idleTime = Math.floor((now.getTime() - lastActivity.getTime()) / 1000)

    // Update session
    await adminSupabase
      .from('system_time_tracking_sessions')
      .update({
        is_active: false,
        logout_at: now.toISOString(),
        total_idle_time_seconds: session.total_idle_time_seconds + idleTime,
        updated_at: now.toISOString()
      })
      .eq('session_id', sessionId)

    // Calculate daily summary
    await adminSupabase.rpc('calculate_daily_time_summary', {
      p_user_id: session.user_id,
      p_date: new Date(session.login_at).toISOString().split('T')[0]
    })
  } catch (error) {
    console.error('Error ending time tracking session:', error)
  }
}

/**
 * Get user's time tracking summary for a date
 * IMPORTANT: Only active time counts for timesheet, not login time
 */
export async function getDailyTimeSummary(
  userId: string,
  date: Date = new Date()
): Promise<{
  billableHours: number // ONLY THIS COUNTS FOR TIMESHEET
  totalActiveTime: number // Active work time (seconds)
  totalIdleTime: number // Idle time (for reference only)
  totalBreakTime: number // Break time (for reference only)
  totalLoggedInTime: number // Login time (for reference only, NOT counted)
  productivityPercentage: number
  activityCount: number
  sessions: number
} | null> {
  try {
    const dateStr = date.toISOString().split('T')[0]

    // Get from timesheet entries (activity-based)
    const { data: timesheet, error: timesheetError } = await adminSupabase
      .from('system_timesheet_entries')
      .select('*')
      .eq('user_id', userId)
      .eq('date', dateStr)
      .single()

    if (timesheetError || !timesheet) {
      // Fallback to daily summary if timesheet not calculated yet
      const { data: summary, error } = await adminSupabase
        .from('system_daily_time_summaries')
        .select('*')
        .eq('user_id', userId)
        .eq('date', dateStr)
        .single()

      if (error || !summary) {
        return null
      }

      return {
        billableHours: summary.total_active_time_seconds / 3600, // ONLY THIS COUNTS
        totalActiveTime: summary.total_active_time_seconds,
        totalIdleTime: summary.total_idle_time_seconds,
        totalBreakTime: summary.total_break_time_seconds,
        totalLoggedInTime: summary.total_logged_in_time_seconds, // Reference only
        productivityPercentage: parseFloat(summary.productivity_percentage) || 0,
        activityCount: summary.activity_count,
        sessions: summary.total_sessions
      }
    }

    return {
      billableHours: parseFloat(timesheet.billable_hours) || 0, // ONLY THIS COUNTS FOR TIMESHEET
      totalActiveTime: timesheet.active_time_seconds,
      totalIdleTime: timesheet.idle_time_seconds, // Reference only
      totalBreakTime: timesheet.break_time_seconds, // Reference only
      totalLoggedInTime: timesheet.logged_in_time_seconds, // Reference only, NOT counted
      productivityPercentage: parseFloat(timesheet.productivity_score) || 0,
      activityCount: timesheet.activity_count,
      sessions: timesheet.total_sessions
    }
  } catch (error) {
    console.error('Error getting daily time summary:', error)
    return null
  }
}

/**
 * Detect and mark idle periods
 */
export async function detectIdlePeriods(): Promise<void> {
  try {
    // Get idle threshold
    const { data: config } = await adminSupabase
      .from('system_idle_time_config')
      .select('*')
      .eq('is_active', true)
      .single()

    if (!config) return

    const idleThreshold = config.idle_threshold_seconds || 300 // 5 minutes
    const breakThreshold = config.break_threshold_seconds || 900 // 15 minutes

    // Find sessions with no recent activity
    const { data: sessions } = await adminSupabase
      .from('system_time_tracking_sessions')
      .select('*')
      .eq('is_active', true)

    if (!sessions) return

    const now = new Date()

    for (const session of sessions) {
      const lastActivity = new Date(session.last_activity_at)
      const secondsSinceActivity = Math.floor((now.getTime() - lastActivity.getTime()) / 1000)

      if (secondsSinceActivity > idleThreshold) {
        // Check if we have an active period
        const { data: activePeriod } = await adminSupabase
          .from('system_activity_time_periods')
          .select('*')
          .eq('session_id', session.session_id)
          .eq('period_type', 'active')
          .is('end_time', null)
          .order('start_time', { ascending: false })
          .limit(1)
          .single()

        if (activePeriod) {
          // End active period
          await adminSupabase
            .from('system_activity_time_periods')
            .update({ end_time: lastActivity.toISOString() })
            .eq('period_id', activePeriod.period_id)

          // Start idle or break period
          const periodType = secondsSinceActivity > breakThreshold ? 'break' : 'idle'
          
          await adminSupabase
            .from('system_activity_time_periods')
            .insert({
              session_id: session.session_id,
              user_id: session.user_id,
              period_type: periodType,
              start_time: lastActivity.toISOString()
            })

          // Update session idle time
          await adminSupabase
            .from('system_time_tracking_sessions')
            .update({
              total_idle_time_seconds: session.total_idle_time_seconds + secondsSinceActivity
            })
            .eq('session_id', session.session_id)
        }
      }
    }
  } catch (error) {
    console.error('Error detecting idle periods:', error)
  }
}

/**
 * Calculate productivity score for a period
 */
export async function calculateProductivityScore(periodId: string): Promise<number> {
  try {
    const { data: period } = await adminSupabase
      .from('system_activity_time_periods')
      .select('*')
      .eq('period_id', periodId)
      .single()

    if (!period || period.period_type !== 'active') {
      return 0
    }

    // Get activity categories
    const { data: categories } = await adminSupabase
      .from('system_activity_categories')
      .select('*')
      .in('activity_type', period.activity_types || [])

    if (!categories || categories.length === 0) {
      return 50 // Default score
    }

    // Calculate weighted score
    let totalWeight = 0
    let weightedSum = 0

    for (const category of categories) {
      const weight = parseFloat(category.productivity_weight) || 1.0
      totalWeight += weight
      weightedSum += weight * (category.is_productive ? 100 : 0)
    }

    const score = totalWeight > 0 ? weightedSum / totalWeight : 50

    // Update period with score
    await adminSupabase
      .from('system_activity_time_periods')
      .update({ productivity_score: score })
      .eq('period_id', periodId)

    return score
  } catch (error) {
    console.error('Error calculating productivity score:', error)
    return 0
  }
}

