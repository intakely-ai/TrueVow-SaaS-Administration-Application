'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'

interface ClosingActivity {
  activity_id: string
  lead_id: string
  activity_type: string
  scheduled_at?: string
  closing_value?: number
  activity_status: string
  notes?: string
  created_at: string
}

export default function ClosingActivitiesPage() {
  const params = useParams()
  const leadId = params.lead_id as string

  const [activities, setActivities] = useState<ClosingActivity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (leadId) {
      fetchActivities()
    }
  }, [leadId])

  async function fetchActivities() {
    try {
      const response = await fetch(`/api/v1/sales/closing/activities/${leadId}`)
      const data = await response.json()
      setActivities(data.activities || [])
    } catch (error) {
      console.error('Error fetching closing activities:', error)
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

  const totalValue = activities.reduce((sum, a) => sum + (a.closing_value || 0), 0)
  const pending = activities.filter(a => a.activity_status === 'pending').length
  const completed = activities.filter(a => a.activity_status === 'completed').length

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/sales" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Closing Activities</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Lead ID: {leadId}</p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total Value
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {formatCurrency(totalValue)}
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Pending
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {pending}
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

      {/* Activities */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="border-b border-tv-border px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Activities</h2>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Create Activity
          </button>
        </div>
        <div className="divide-y divide-tv-border">
          {activities.length > 0 ? (
            activities.map((activity) => (
              <div key={activity.activity_id} className="px-6 py-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-sm font-semibold text-tv-text-primary">
                        {activity.activity_type.replace('_', ' ')}
                      </h3>
                      {activity.closing_value && (
                        <span className="text-sm font-semibold text-tv-accent-primary">
                          {formatCurrency(activity.closing_value)}
                        </span>
                      )}
                    </div>
                    {activity.notes && (
                      <p className="text-xs text-tv-text-secondary mt-1">{activity.notes}</p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-xs text-tv-text-secondary">
                      {activity.scheduled_at && <span>Scheduled: {formatDate(activity.scheduled_at)}</span>}
                      <span>Created: {formatDate(activity.created_at)}</span>
                    </div>
                  </div>
                  <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                    activity.activity_status === 'completed'
                      ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                      : activity.activity_status === 'cancelled'
                      ? 'bg-tv-accent-danger/10 text-tv-accent-danger'
                      : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                  }`}>
                    {activity.activity_status}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="px-6 py-6 text-center text-sm text-tv-text-secondary">
              No closing activities found
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

