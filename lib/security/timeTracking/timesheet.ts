/**
 * Timesheet Management
 * 
 * Timesheets are based ONLY on activity, NOT login time
 * Login time is tracked for reference but NOT counted
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface TimesheetEntry {
  date: string
  billableHours: number // ONLY THIS COUNTS
  activeTimeSeconds: number // ONLY THIS COUNTS
  loggedInTimeSeconds: number // Reference only, NOT counted
  idleTimeSeconds: number // Reference only, NOT counted
  breakTimeSeconds: number // Reference only, NOT counted
  activityCount: number
  productivityScore: number
  desktopHours: number
  mobileHours: number
}

export interface TimesheetSummary {
  periodType: 'weekly' | 'monthly'
  periodStart: string
  periodEnd: string
  totalBillableHours: number // ONLY THIS COUNTS
  totalActiveHours: number // ONLY THIS COUNTS
  totalLoggedInHours: number // Reference only, NOT counted
  totalIdleHours: number // Reference only, NOT counted
  totalBreakHours: number // Reference only, NOT counted
  daysWithActivity: number
  averageProductivity: number
}

/**
 * Get timesheet entry for a specific date
 * IMPORTANT: Only active time counts, not login time
 */
export async function getTimesheetEntry(
  userId: string,
  date: Date = new Date()
): Promise<TimesheetEntry | null> {
  try {
    const dateStr = date.toISOString().split('T')[0]

    // Calculate timesheet from activity if not exists
    await adminSupabase.rpc('calculate_timesheet_from_activity', {
      p_user_id: userId,
      p_date: dateStr
    })

    const { data, error } = await adminSupabase
      .from('system_timesheet_entries')
      .select('*')
      .eq('user_id', userId)
      .eq('date', dateStr)
      .single()

    if (error || !data) {
      return null
    }

    return {
      date: dateStr,
      billableHours: parseFloat(data.billable_hours) || 0, // ONLY THIS COUNTS
      activeTimeSeconds: data.active_time_seconds, // ONLY THIS COUNTS
      loggedInTimeSeconds: data.logged_in_time_seconds, // Reference only
      idleTimeSeconds: data.idle_time_seconds, // Reference only
      breakTimeSeconds: data.break_time_seconds, // Reference only
      activityCount: data.activity_count,
      productivityScore: parseFloat(data.productivity_score) || 0,
      desktopHours: (data.desktop_time_seconds || 0) / 3600,
      mobileHours: (data.mobile_time_seconds || 0) / 3600
    }
  } catch (error) {
    console.error('Error getting timesheet entry:', error)
    return null
  }
}

/**
 * Get timesheet entries for a date range
 * IMPORTANT: Only active time counts, not login time
 */
export async function getTimesheetEntries(
  userId: string,
  startDate: Date,
  endDate: Date
): Promise<TimesheetEntry[]> {
  try {
    const startStr = startDate.toISOString().split('T')[0]
    const endStr = endDate.toISOString().split('T')[0]

    const { data, error } = await adminSupabase
      .from('system_timesheet_entries')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startStr)
      .lte('date', endStr)
      .order('date', { ascending: true })

    if (error || !data) {
      return []
    }

    return data.map(entry => ({
      date: entry.date,
      billableHours: parseFloat(entry.billable_hours) || 0, // ONLY THIS COUNTS
      activeTimeSeconds: entry.active_time_seconds, // ONLY THIS COUNTS
      loggedInTimeSeconds: entry.logged_in_time_seconds, // Reference only
      idleTimeSeconds: entry.idle_time_seconds, // Reference only
      breakTimeSeconds: entry.break_time_seconds, // Reference only
      activityCount: entry.activity_count,
      productivityScore: parseFloat(entry.productivity_score) || 0,
      desktopHours: (entry.desktop_time_seconds || 0) / 3600,
      mobileHours: (entry.mobile_time_seconds || 0) / 3600
    }))
  } catch (error) {
    console.error('Error getting timesheet entries:', error)
    return []
  }
}

/**
 * Get weekly timesheet summary
 * IMPORTANT: Only active time counts, not login time
 */
export async function getWeeklyTimesheet(
  userId: string,
  weekStart: Date
): Promise<TimesheetSummary | null> {
  try {
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 6)

    const startStr = weekStart.toISOString().split('T')[0]
    const endStr = weekEnd.toISOString().split('T')[0]

    // Get all entries for the week
    const entries = await getTimesheetEntries(userId, weekStart, weekEnd)

    if (entries.length === 0) {
      return null
    }

    const totalActiveHours = entries.reduce((sum, e) => sum + e.billableHours, 0) // ONLY THIS COUNTS
    const totalLoggedInHours = entries.reduce((sum, e) => sum + (e.loggedInTimeSeconds / 3600), 0) // Reference only
    const totalIdleHours = entries.reduce((sum, e) => sum + (e.idleTimeSeconds / 3600), 0) // Reference only
    const totalBreakHours = entries.reduce((sum, e) => sum + (e.breakTimeSeconds / 3600), 0) // Reference only
    const daysWithActivity = entries.filter(e => e.activeTimeSeconds > 0).length
    const avgProductivity = entries.reduce((sum, e) => sum + e.productivityScore, 0) / entries.length

    return {
      periodType: 'weekly',
      periodStart: startStr,
      periodEnd: endStr,
      totalBillableHours: totalActiveHours, // ONLY THIS COUNTS
      totalActiveHours, // ONLY THIS COUNTS
      totalLoggedInHours, // Reference only, NOT counted
      totalIdleHours, // Reference only, NOT counted
      totalBreakHours, // Reference only, NOT counted
      daysWithActivity,
      averageProductivity: avgProductivity
    }
  } catch (error) {
    console.error('Error getting weekly timesheet:', error)
    return null
  }
}

/**
 * Get monthly timesheet summary
 * IMPORTANT: Only active time counts, not login time
 */
export async function getMonthlyTimesheet(
  userId: string,
  month: number,
  year: number
): Promise<TimesheetSummary | null> {
  try {
    const startDate = new Date(year, month - 1, 1)
    const endDate = new Date(year, month, 0)

    const startStr = startDate.toISOString().split('T')[0]
    const endStr = endDate.toISOString().split('T')[0]

    // Get all entries for the month
    const entries = await getTimesheetEntries(userId, startDate, endDate)

    if (entries.length === 0) {
      return null
    }

    const totalActiveHours = entries.reduce((sum, e) => sum + e.billableHours, 0) // ONLY THIS COUNTS
    const totalLoggedInHours = entries.reduce((sum, e) => sum + (e.loggedInTimeSeconds / 3600), 0) // Reference only
    const totalIdleHours = entries.reduce((sum, e) => sum + (e.idleTimeSeconds / 3600), 0) // Reference only
    const totalBreakHours = entries.reduce((sum, e) => sum + (e.breakTimeSeconds / 3600), 0) // Reference only
    const daysWithActivity = entries.filter(e => e.activeTimeSeconds > 0).length
    const avgProductivity = entries.reduce((sum, e) => sum + e.productivityScore, 0) / entries.length

    return {
      periodType: 'monthly',
      periodStart: startStr,
      periodEnd: endStr,
      totalBillableHours: totalActiveHours, // ONLY THIS COUNTS
      totalActiveHours, // ONLY THIS COUNTS
      totalLoggedInHours, // Reference only, NOT counted
      totalIdleHours, // Reference only, NOT counted
      totalBreakHours, // Reference only, NOT counted
      daysWithActivity,
      averageProductivity: avgProductivity
    }
  } catch (error) {
    console.error('Error getting monthly timesheet:', error)
    return null
  }
}

