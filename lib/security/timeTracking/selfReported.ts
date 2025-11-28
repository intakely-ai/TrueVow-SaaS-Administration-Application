/**
 * Self-Reported Time Tracking
 * 
 * Allows employees to manually enter time spent on activities
 * outside the system (research, meetings, admin work, etc.)
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface SelfReportedTime {
  entryId: string
  userId: string
  entryDate: string
  startTime: string
  endTime: string
  durationMinutes: number
  activityType: 'research' | 'meeting' | 'training' | 'admin' | 'other'
  activityDescription: string
  relatedOutcomeId?: string
  relatedTenantId?: string
  relatedProjectId?: string
  isBillable: boolean
  billableRate?: number
  status: 'pending' | 'approved' | 'rejected'
  approvedBy?: string
  approvedAt?: string
  rejectionReason?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

/**
 * Create self-reported time entry
 */
export async function createSelfReportedTime(
  userId: string,
  entry: {
    entryDate: string
    startTime: string
    endTime: string
    durationMinutes: number
    activityType: 'research' | 'meeting' | 'training' | 'admin' | 'other'
    activityDescription: string
    relatedOutcomeId?: string
    relatedTenantId?: string
    relatedProjectId?: string
    isBillable?: boolean
    billableRate?: number
    notes?: string
  }
): Promise<SelfReportedTime | null> {
  try {
    const { data, error } = await adminSupabase
      .from('system_self_reported_time')
      .insert({
        user_id: userId,
        entry_date: entry.entryDate,
        start_time: entry.startTime,
        end_time: entry.endTime,
        duration_minutes: entry.durationMinutes,
        activity_type: entry.activityType,
        activity_description: entry.activityDescription,
        related_outcome_id: entry.relatedOutcomeId,
        related_tenant_id: entry.relatedTenantId,
        related_project_id: entry.relatedProjectId,
        is_billable: entry.isBillable || false,
        billable_rate: entry.billableRate,
        notes: entry.notes,
        status: 'pending'
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating self-reported time:', error)
      return null
    }

    return mapSelfReportedFromDb(data)
  } catch (error) {
    console.error('Error creating self-reported time:', error)
    return null
  }
}

/**
 * Get self-reported time entries for a date range
 */
export async function getSelfReportedTime(
  userId: string,
  startDate: Date,
  endDate: Date,
  status?: 'pending' | 'approved' | 'rejected'
): Promise<SelfReportedTime[]> {
  try {
    let query = adminSupabase
      .from('system_self_reported_time')
      .select('*')
      .eq('user_id', userId)
      .gte('entry_date', startDate.toISOString().split('T')[0])
      .lte('entry_date', endDate.toISOString().split('T')[0])
      .order('entry_date', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error || !data) {
      return []
    }

    return data.map(mapSelfReportedFromDb)
  } catch (error) {
    console.error('Error getting self-reported time:', error)
    return []
  }
}

/**
 * Approve self-reported time entry
 */
export async function approveSelfReportedTime(
  entryId: string,
  approvedBy: string
): Promise<SelfReportedTime | null> {
  try {
    const { data, error } = await adminSupabase
      .from('system_self_reported_time')
      .update({
        status: 'approved',
        approved_by: approvedBy,
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('entry_id', entryId)
      .select()
      .single()

    if (error) {
      console.error('Error approving self-reported time:', error)
      return null
    }

    return mapSelfReportedFromDb(data)
  } catch (error) {
    console.error('Error approving self-reported time:', error)
    return null
  }
}

/**
 * Reject self-reported time entry
 */
export async function rejectSelfReportedTime(
  entryId: string,
  approvedBy: string,
  rejectionReason: string
): Promise<SelfReportedTime | null> {
  try {
    const { data, error } = await adminSupabase
      .from('system_self_reported_time')
      .update({
        status: 'rejected',
        approved_by: approvedBy,
        rejection_reason: rejectionReason,
        updated_at: new Date().toISOString()
      })
      .eq('entry_id', entryId)
      .select()
      .single()

    if (error) {
      console.error('Error rejecting self-reported time:', error)
      return null
    }

    return mapSelfReportedFromDb(data)
  } catch (error) {
    console.error('Error rejecting self-reported time:', error)
    return null
  }
}

/**
 * Map database entry to SelfReportedTime
 */
function mapSelfReportedFromDb(data: any): SelfReportedTime {
  return {
    entryId: data.entry_id,
    userId: data.user_id,
    entryDate: data.entry_date,
    startTime: data.start_time,
    endTime: data.end_time,
    durationMinutes: data.duration_minutes,
    activityType: data.activity_type,
    activityDescription: data.activity_description,
    relatedOutcomeId: data.related_outcome_id,
    relatedTenantId: data.related_tenant_id,
    relatedProjectId: data.related_project_id,
    isBillable: data.is_billable,
    billableRate: data.billable_rate ? parseFloat(data.billable_rate) : undefined,
    status: data.status,
    approvedBy: data.approved_by,
    approvedAt: data.approved_at,
    rejectionReason: data.rejection_reason,
    notes: data.notes,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  }
}

