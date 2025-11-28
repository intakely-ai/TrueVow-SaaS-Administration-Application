/**
 * Shared Timesheet Types
 * Used by both SaaS Admin and Tenant App
 */

export interface TimesheetEntry {
  entry_id?: string // Optional for creates
  tenant_id: string
  user_id: string
  start_time: string // ISO 8601
  end_time?: string // ISO 8601
  duration_minutes?: number // Calculated or manual
  activity_description: string
  notes?: string
  is_billable: boolean
  billing_rate?: number // Rate per hour
  client_id?: string
  matter_id?: string
  session_id?: string
}

export interface TimesheetSummary {
  total_entries: number
  total_minutes: number
  total_hours: number
  billable_minutes: number
  billable_hours: number
  non_billable_minutes: number
  non_billable_hours: number
  total_billing: number
}

