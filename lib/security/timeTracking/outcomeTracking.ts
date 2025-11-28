/**
 * Outcome-Based Time Tracking
 * 
 * Tracks outcomes (tickets resolved, tenants onboarded, etc.)
 * with deadlines, progress visualization, and strong notification cadence
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface OutcomeTracking {
  outcomeId: string
  userId: string
  outcomeType: string
  outcomeTitle: string
  outcomeDescription?: string
  targetValue?: number
  currentValue: number
  progressPercentage: number
  windowStartDate: string
  windowEndDate: string
  deadlineAt?: string
  daysRemaining: number
  hoursRemaining?: number
  status: 'not_started' | 'in_progress' | 'at_risk' | 'completed' | 'overdue' | 'cancelled'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  relatedTenantId?: string
  relatedTicketId?: string
  relatedProjectId?: string
  tags?: string[]
  completedAt?: string
  createdAt: string
  updatedAt: string
}

export interface OutcomeProgressChart {
  outcomeId: string
  outcomeTitle: string
  progressPercentage: number
  currentValue: number
  targetValue?: number
  daysRemaining: number
  hoursRemaining?: number
  status: string
  priority: string
  timeElapsedPercentage: number // How much of time window has elapsed
  progressVsTime: 'ahead' | 'on_track' | 'behind' | 'at_risk' // Progress vs time comparison
}

/**
 * Create a new outcome to track
 */
export async function createOutcome(
  userId: string,
  outcome: {
    outcomeType: string
    outcomeTitle: string
    outcomeDescription?: string
    targetValue?: number
    windowStartDate: string
    windowEndDate: string
    deadlineAt?: string
    priority?: 'low' | 'medium' | 'high' | 'urgent'
    relatedTenantId?: string
    relatedTicketId?: string
    relatedProjectId?: string
    tags?: string[]
  }
): Promise<OutcomeTracking | null> {
  try {
    const { data, error } = await adminSupabase
      .from('system_outcome_tracking')
      .insert({
        user_id: userId,
        outcome_type: outcome.outcomeType,
        outcome_title: outcome.outcomeTitle,
        outcome_description: outcome.outcomeDescription,
        target_value: outcome.targetValue,
        window_start_date: outcome.windowStartDate,
        window_end_date: outcome.windowEndDate,
        deadline_at: outcome.deadlineAt,
        priority: outcome.priority || 'medium',
        related_tenant_id: outcome.relatedTenantId,
        related_ticket_id: outcome.relatedTicketId,
        related_project_id: outcome.relatedProjectId,
        tags: outcome.tags || []
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating outcome:', error)
      return null
    }

    return mapOutcomeFromDb(data)
  } catch (error) {
    console.error('Error creating outcome:', error)
    return null
  }
}

/**
 * Update outcome progress
 */
export async function updateOutcomeProgress(
  outcomeId: string,
  currentValue: number
): Promise<OutcomeTracking | null> {
  try {
    const { data, error } = await adminSupabase
      .from('system_outcome_tracking')
      .update({
        current_value: currentValue,
        updated_at: new Date().toISOString()
      })
      .eq('outcome_id', outcomeId)
      .select()
      .single()

    if (error) {
      console.error('Error updating outcome progress:', error)
      return null
    }

    return mapOutcomeFromDb(data)
  } catch (error) {
    console.error('Error updating outcome progress:', error)
    return null
  }
}

/**
 * Get all outcomes for a user with progress charts
 */
export async function getUserOutcomes(
  userId: string,
  status?: string,
  priority?: string
): Promise<OutcomeProgressChart[]> {
  try {
    let query = adminSupabase
      .from('system_outcome_tracking')
      .select('*')
      .eq('user_id', userId)
      .order('deadline_at', { ascending: true, nullsLast: true })

    if (status) {
      query = query.eq('status', status)
    }

    if (priority) {
      query = query.eq('priority', priority)
    }

    const { data, error } = await query

    if (error || !data) {
      return []
    }

    return data.map(outcome => calculateProgressChart(outcome))
  } catch (error) {
    console.error('Error getting user outcomes:', error)
    return []
  }
}

/**
 * Get outcomes at risk (need attention)
 */
export async function getAtRiskOutcomes(userId?: string): Promise<OutcomeProgressChart[]> {
  try {
    let query = adminSupabase
      .from('system_outcome_tracking')
      .select('*')
      .in('status', ['at_risk', 'overdue'])
      .order('deadline_at', { ascending: true, nullsLast: true })

    if (userId) {
      query = query.eq('user_id', userId)
    }

    const { data, error } = await query

    if (error || !data) {
      return []
    }

    return data.map(outcome => calculateProgressChart(outcome))
  } catch (error) {
    console.error('Error getting at-risk outcomes:', error)
    return []
  }
}

/**
 * Calculate progress chart data
 */
function calculateProgressChart(outcome: any): OutcomeProgressChart {
  const now = new Date()
  const startDate = new Date(outcome.window_start_date)
  const endDate = new Date(outcome.window_end_date)
  const deadline = outcome.deadline_at ? new Date(outcome.deadline_at) : endDate

  // Calculate time elapsed percentage
  const totalWindowMs = endDate.getTime() - startDate.getTime()
  const elapsedMs = now.getTime() - startDate.getTime()
  const timeElapsedPercentage = totalWindowMs > 0 
    ? Math.min(100, Math.max(0, (elapsedMs / totalWindowMs) * 100))
    : 0

  // Calculate days/hours remaining
  const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  const hoursRemaining = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60)

  // Compare progress vs time
  const progressPercentage = parseFloat(outcome.progress_percentage) || 0
  let progressVsTime: 'ahead' | 'on_track' | 'behind' | 'at_risk' = 'on_track'

  if (progressPercentage > timeElapsedPercentage + 10) {
    progressVsTime = 'ahead'
  } else if (progressPercentage < timeElapsedPercentage - 20) {
    progressVsTime = 'at_risk'
  } else if (progressPercentage < timeElapsedPercentage - 10) {
    progressVsTime = 'behind'
  }

  return {
    outcomeId: outcome.outcome_id,
    outcomeTitle: outcome.outcome_title,
    progressPercentage,
    currentValue: outcome.current_value,
    targetValue: outcome.target_value,
    daysRemaining: Math.max(0, daysRemaining),
    hoursRemaining: hoursRemaining > 0 ? hoursRemaining : undefined,
    status: outcome.status,
    priority: outcome.priority,
    timeElapsedPercentage,
    progressVsTime
  }
}

/**
 * Map database outcome to OutcomeTracking
 */
function mapOutcomeFromDb(data: any): OutcomeTracking {
  return {
    outcomeId: data.outcome_id,
    userId: data.user_id,
    outcomeType: data.outcome_type,
    outcomeTitle: data.outcome_title,
    outcomeDescription: data.outcome_description,
    targetValue: data.target_value,
    currentValue: data.current_value,
    progressPercentage: parseFloat(data.progress_percentage) || 0,
    windowStartDate: data.window_start_date,
    windowEndDate: data.window_end_date,
    deadlineAt: data.deadline_at,
    daysRemaining: data.days_remaining,
    hoursRemaining: data.hours_remaining ? parseFloat(data.hours_remaining) : undefined,
    status: data.status,
    priority: data.priority,
    relatedTenantId: data.related_tenant_id,
    relatedTicketId: data.related_ticket_id,
    relatedProjectId: data.related_project_id,
    tags: data.tags || [],
    completedAt: data.completed_at,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  }
}

