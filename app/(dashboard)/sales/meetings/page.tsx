'use client'

import { useEffect, useState } from 'react'
import { formatDate } from '@/lib/utils/formatters'

interface Meeting {
  meeting_id: string
  lead_id: string
  meeting_type: string
  scheduled_at: string
  duration_minutes: number
  meeting_status: string
  meeting_url?: string
  leads?: {
    firm_name: string
    contact_name: string
  }
}

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'completed'>('all')

  useEffect(() => {
    fetchMeetings()
  }, [filter])

  async function fetchMeetings() {
    try {
      const url = filter === 'all'
        ? '/api/v1/sales/meetings'
        : `/api/v1/sales/meetings?meeting_status=${filter}`
      
      const response = await fetch(url)
      const data = await response.json()
      setMeetings(data.meetings || [])
    } catch (error) {
      console.error('Error fetching meetings:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-tv-accent-primary border-r-transparent"></div>
          <p className="mt-4 text-tv-text-secondary">Loading...</p>
        </div>
      </div>
    )
  }

  const scheduled = meetings.filter(m => m.meeting_status === 'scheduled').length
  const completed = meetings.filter(m => m.meeting_status === 'completed').length

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Meetings</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Schedule and track sales meetings</p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Schedule Meeting
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Scheduled
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {scheduled}
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Completed
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
            {completed}
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'all'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('scheduled')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'scheduled'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Scheduled
        </button>
        <button
          onClick={() => setFilter('completed')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'completed'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Completed
        </button>
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Lead
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Scheduled
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Duration
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {meetings.length > 0 ? (
                meetings.map((meeting, idx) => (
                  <tr
                    key={meeting.meeting_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {meeting.leads?.firm_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {meeting.meeting_type.replace('_', ' ')}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(meeting.scheduled_at)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {meeting.duration_minutes} min
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        meeting.meeting_status === 'completed'
                          ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                          : meeting.meeting_status === 'cancelled'
                          ? 'bg-tv-accent-danger/10 text-tv-accent-danger'
                          : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                      }`}>
                        {meeting.meeting_status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-sm text-tv-text-secondary">
                    No meetings found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

