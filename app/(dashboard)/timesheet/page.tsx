'use client'

import { useState, useEffect } from 'react'
import { formatDate, formatCurrency } from '@/lib/utils/formatters'

interface TimesheetEntry {
  entry_id: string
  tenant_id: string
  user_id: string
  user_name?: string
  start_time: string
  end_time: string | null
  duration_minutes: number
  activity_description: string
  is_billable: boolean
  billing_rate: number | null
  client_id: string | null
  client_name?: string
  matter_id: string | null
  matter_name?: string
  session_id: string | null
  notes: string | null
  created_at: string
}

interface TimesheetSummary {
  total_entries: number
  total_minutes: number
  total_hours: number
  billable_minutes: number
  billable_hours: number
  non_billable_minutes: number
  non_billable_hours: number
  total_billing: number
}

export default function TimesheetPage() {
  const [entries, setEntries] = useState<TimesheetEntry[]>([])
  const [summary, setSummary] = useState<TimesheetSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({
    start_date: new Date(new Date().setDate(1)).toISOString().split('T')[0], // First day of month
    end_date: new Date().toISOString().split('T')[0], // Today
  })
  const [filterUserId, setFilterUserId] = useState<string>('')

  useEffect(() => {
    fetchTimesheetData()
  }, [dateRange, filterUserId])

  async function fetchTimesheetData() {
    try {
      setLoading(true)
      
      // Build query params
      const params = new URLSearchParams({
        tenant_id: 'current-tenant-id', // TODO: Get from auth context
        ...(dateRange.start_date && { start_date: dateRange.start_date }),
        ...(dateRange.end_date && { end_date: dateRange.end_date }),
        ...(filterUserId && { user_id: filterUserId }),
      })

      // Fetch entries
      const entriesResponse = await fetch(`/api/v1/timesheet/entries?${params.toString()}`)
      if (!entriesResponse.ok) throw new Error('Failed to fetch entries')
      const entriesData = await entriesResponse.json()
      setEntries(entriesData.entries || [])

      // Fetch summary
      const summaryResponse = await fetch(`/api/v1/timesheet/summary?${params.toString()}`)
      if (!summaryResponse.ok) throw new Error('Failed to fetch summary')
      const summaryData = await summaryResponse.json()
      setSummary(summaryData.summary || null)
    } catch (error: any) {
      console.error('Error fetching timesheet data:', error)
      setEntries([])
      setSummary(null)
    } finally {
      setLoading(false)
    }
  }

  function formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours === 0) return `${mins}m`
    if (mins === 0) return `${hours}h`
    return `${hours}h ${mins}m`
  }

  function formatTime(dateString: string): string {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const billableEntries = entries.filter((e) => e.is_billable)
  const nonBillableEntries = entries.filter((e) => !e.is_billable)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Timesheet Tracking</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Track billable and non-billable time entries across your team.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="date"
            value={dateRange.start_date}
            onChange={(e) => setDateRange({ ...dateRange, start_date: e.target.value })}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-2 text-xs text-tv-text-primary"
          />
          <input
            type="date"
            value={dateRange.end_date}
            onChange={(e) => setDateRange({ ...dateRange, end_date: e.target.value })}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-2 text-xs text-tv-text-primary"
          />
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + New Entry
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Total Hours
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
              {summary.total_hours.toFixed(1)}h
            </div>
            <div className="mt-1 text-xs text-tv-text-secondary">
              {summary.total_entries} entries
            </div>
            <div className="mt-3 h-2 rounded-full bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary" />
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Billable Hours
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
              {summary.billable_hours.toFixed(1)}h
            </div>
            <div className="mt-1 text-xs text-tv-text-secondary">
              {billableEntries.length} entries
            </div>
            <div className="mt-3 h-2 rounded-full bg-tv-accent-secondary/70" />
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Non-Billable Hours
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-text-secondary">
              {summary.non_billable_hours.toFixed(1)}h
            </div>
            <div className="mt-1 text-xs text-tv-text-secondary">
              {nonBillableEntries.length} entries
            </div>
            <div className="mt-3 h-2 rounded-full bg-tv-border" />
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Total Billing
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
              {formatCurrency(summary.total_billing)}
            </div>
            <div className="mt-1 text-xs text-tv-text-secondary">
              Billable time value
            </div>
            <div className="mt-3 h-2 rounded-full bg-gradient-to-r from-tv-accent-secondary to-tv-accent-primary" />
          </div>
        </div>
      )}

      {/* Timesheet Entries Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="flex flex-col gap-3 border-b border-tv-border px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-tv-text-primary">Time Entries</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              All time entries for the selected date range.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary">
              All
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary">
              Billable
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary">
              Non-Billable
            </button>
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-8 text-center text-sm text-tv-text-secondary">
            Loading timesheet entries...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-t border-tv-border text-sm">
              <thead className="bg-tv-bg-secondary">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Activity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Client/Matter
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Duration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Billable
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.length > 0 ? (
                  entries.map((entry, idx) => (
                    <tr
                      key={entry.entry_id}
                      className={`border-t border-tv-border transition-colors ${
                        idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                      } hover:bg-tv-accent-primary/5`}
                    >
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                        {formatDate(entry.start_time)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                        {entry.user_name || entry.user_id}
                      </td>
                      <td className="px-6 py-3 text-sm text-tv-text-primary">
                        <div className="font-medium">{entry.activity_description}</div>
                        {entry.notes && (
                          <div className="mt-1 text-xs text-tv-text-secondary">{entry.notes}</div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                        {entry.client_name && (
                          <div>{entry.client_name}</div>
                        )}
                        {entry.matter_name && (
                          <div className="text-xs">{entry.matter_name}</div>
                        )}
                        {!entry.client_name && !entry.matter_name && '—'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                        {formatDuration(entry.duration_minutes)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm">
                        <span
                          className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                            entry.is_billable
                              ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                              : 'bg-tv-border/40 text-tv-text-secondary'
                          }`}
                        >
                          {entry.is_billable ? 'Billable' : 'Non-Billable'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                        {entry.is_billable && entry.billing_rate
                          ? formatCurrency((entry.duration_minutes / 60) * entry.billing_rate)
                          : '—'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                    >
                      No time entries found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

