'use client'

import { useEffect, useState } from 'react'
import { formatDate } from '@/lib/utils/formatters'

interface Followup {
  followup_id: string
  lead_id: string
  followup_type: string
  scheduled_at: string
  followup_status: string
  followup_content?: string
  leads?: {
    firm_name: string
    contact_name: string
  }
}

export default function FollowupsPage() {
  const [followups, setFollowups] = useState<Followup[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'completed'>('all')

  useEffect(() => {
    fetchFollowups()
  }, [filter])

  async function fetchFollowups() {
    try {
      const url = filter === 'all'
        ? '/api/v1/sales/followups'
        : `/api/v1/sales/followups?followup_status=${filter}`
      
      const response = await fetch(url)
      const data = await response.json()
      setFollowups(data.followups || [])
    } catch (error) {
      console.error('Error fetching follow-ups:', error)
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

  const scheduled = followups.filter(f => f.followup_status === 'scheduled').length
  const completed = followups.filter(f => f.followup_status === 'completed').length

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Follow-ups</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Manage scheduled follow-ups with leads</p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Schedule Follow-up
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
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {followups.length > 0 ? (
                followups.map((followup, idx) => (
                  <tr
                    key={followup.followup_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {followup.leads?.firm_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {followup.followup_type.replace('_', ' ')}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(followup.scheduled_at)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        followup.followup_status === 'completed'
                          ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                          : followup.followup_status === 'cancelled'
                          ? 'bg-tv-accent-danger/10 text-tv-accent-danger'
                          : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                      }`}>
                        {followup.followup_status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-6 text-center text-sm text-tv-text-secondary">
                    No follow-ups found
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

