/**
 * Calendar-Based Time Tracking
 * 
 * Tracks time for non-system activities:
 * - Sales calls
 * - Web research
 * - Meetings
 * - Training
 * - Other activities
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface CalendarTimeEntry {
  entryId: string
  userId: string
  eventTitle: string
  eventDescription?: string
  eventType: 'sales_call' | 'web_research' | 'meeting' | 'training' | 'other'
  startTime: string
  endTime: string
  durationMinutes: number
  relatedOutcomeId?: string
  relatedTenantId?: string
  relatedContactId?: string
  relatedLeadId?: string
  calendarEventId?: string
  calendarProvider?: 'google' | 'outlook' | 'internal'
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'no_show'
  notes?: string
  createdAt: string
  updatedAt: string
}

/**
 * Create calendar time entry
 */
export async function createCalendarEntry(
  userId: string,
  entry: {
    eventTitle: string
    eventDescription?: string
    eventType: 'sales_call' | 'web_research' | 'meeting' | 'training' | 'other'
    startTime: string
    endTime: string
    relatedOutcomeId?: string
    relatedTenantId?: string
    relatedContactId?: string
    relatedLeadId?: string
    calendarEventId?: string
    calendarProvider?: 'google' | 'outlook' | 'internal'
    notes?: string
  }
): Promise<CalendarTimeEntry | null> {
  try {
    const { data, error } = await adminSupabase
      .from('system_calendar_time_entries')
      .insert({
        user_id: userId,
        event_title: entry.eventTitle,
        event_description: entry.eventDescription,
        event_type: entry.eventType,
        start_time: entry.startTime,
        end_time: entry.endTime,
        related_outcome_id: entry.relatedOutcomeId,
        related_tenant_id: entry.relatedTenantId,
        related_contact_id: entry.relatedContactId,
        related_lead_id: entry.relatedLeadId,
        calendar_event_id: entry.calendarEventId,
        calendar_provider: entry.calendarProvider || 'internal',
        notes: entry.notes
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating calendar entry:', error)
      return null
    }

    return mapCalendarEntryFromDb(data)
  } catch (error) {
    console.error('Error creating calendar entry:', error)
    return null
  }
}

/**
 * Get calendar entries for a date range
 */
export async function getCalendarEntries(
  userId: string,
  startDate: Date,
  endDate: Date
): Promise<CalendarTimeEntry[]> {
  try {
    const { data, error } = await adminSupabase
      .from('system_calendar_time_entries')
      .select('*')
      .eq('user_id', userId)
      .gte('start_time', startDate.toISOString())
      .lte('end_time', endDate.toISOString())
      .order('start_time', { ascending: true })

    if (error || !data) {
      return []
    }

    return data.map(mapCalendarEntryFromDb)
  } catch (error) {
    console.error('Error getting calendar entries:', error)
    return []
  }
}

/**
 * Update calendar entry status
 */
export async function updateCalendarEntryStatus(
  entryId: string,
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'no_show'
): Promise<CalendarTimeEntry | null> {
  try {
    const { data, error } = await adminSupabase
      .from('system_calendar_time_entries')
      .update({
        status,
        updated_at: new Date().toISOString()
      })
      .eq('entry_id', entryId)
      .select()
      .single()

    if (error) {
      console.error('Error updating calendar entry:', error)
      return null
    }

    return mapCalendarEntryFromDb(data)
  } catch (error) {
    console.error('Error updating calendar entry:', error)
    return null
  }
}

/**
 * Map database entry to CalendarTimeEntry
 */
function mapCalendarEntryFromDb(data: any): CalendarTimeEntry {
  return {
    entryId: data.entry_id,
    userId: data.user_id,
    eventTitle: data.event_title,
    eventDescription: data.event_description,
    eventType: data.event_type,
    startTime: data.start_time,
    endTime: data.end_time,
    durationMinutes: data.duration_minutes,
    relatedOutcomeId: data.related_outcome_id,
    relatedTenantId: data.related_tenant_id,
    relatedContactId: data.related_contact_id,
    relatedLeadId: data.related_lead_id,
    calendarEventId: data.calendar_event_id,
    calendarProvider: data.calendar_provider,
    status: data.status,
    notes: data.notes,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  }
}

