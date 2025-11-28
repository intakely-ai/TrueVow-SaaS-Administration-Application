/**
 * Unified Time Tracking
 * 
 * Combines all time sources:
 * - Activity-based (system activities)
 * - Calendar-based (calls, research, meetings)
 * - Self-reported (manual entries)
 * 
 * Simple, unified view for employees
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface UnifiedTimeSummary {
  date: string
  activityTimeHours: number
  calendarTimeHours: number
  selfReportedTimeHours: number
  totalTimeHours: number
  outcomesCompleted: number
  outcomesInProgress: number
  outcomesAtRisk: number
}

/**
 * Get unified time summary for a date
 */
export async function getUnifiedTimeSummary(
  userId: string,
  date: Date = new Date()
): Promise<UnifiedTimeSummary | null> {
  try {
    const dateStr = date.toISOString().split('T')[0]

    // Calculate unified summary
    await adminSupabase.rpc('calculate_unified_time_summary', {
      p_user_id: userId,
      p_date: dateStr
    })

    // Get summary
    const { data, error } = await adminSupabase
      .from('system_unified_time_summary')
      .select('*')
      .eq('user_id', userId)
      .eq('date', dateStr)
      .single()

    if (error || !data) {
      return null
    }

    return {
      date: dateStr,
      activityTimeHours: parseFloat(data.activity_time_hours) || 0,
      calendarTimeHours: parseFloat(data.calendar_time_hours) || 0,
      selfReportedTimeHours: parseFloat(data.self_reported_time_hours) || 0,
      totalTimeHours: parseFloat(data.total_time_hours) || 0,
      outcomesCompleted: data.outcomes_completed || 0,
      outcomesInProgress: data.outcomes_in_progress || 0,
      outcomesAtRisk: data.outcomes_at_risk || 0
    }
  } catch (error) {
    console.error('Error getting unified time summary:', error)
    return null
  }
}

/**
 * Get unified time summary for a date range
 */
export async function getUnifiedTimeSummaryRange(
  userId: string,
  startDate: Date,
  endDate: Date
): Promise<UnifiedTimeSummary[]> {
  try {
    const startStr = startDate.toISOString().split('T')[0]
    const endStr = endDate.toISOString().split('T')[0]

    const { data, error } = await adminSupabase
      .from('system_unified_time_summary')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startStr)
      .lte('date', endStr)
      .order('date', { ascending: true })

    if (error || !data) {
      return []
    }

    return data.map(item => ({
      date: item.date,
      activityTimeHours: parseFloat(item.activity_time_hours) || 0,
      calendarTimeHours: parseFloat(item.calendar_time_hours) || 0,
      selfReportedTimeHours: parseFloat(item.self_reported_time_hours) || 0,
      totalTimeHours: parseFloat(item.total_time_hours) || 0,
      outcomesCompleted: item.outcomes_completed || 0,
      outcomesInProgress: item.outcomes_in_progress || 0,
      outcomesAtRisk: item.outcomes_at_risk || 0
    }))
  } catch (error) {
    console.error('Error getting unified time summary range:', error)
    return []
  }
}

