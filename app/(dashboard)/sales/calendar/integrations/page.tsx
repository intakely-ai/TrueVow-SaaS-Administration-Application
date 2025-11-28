'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface CalendarIntegration {
  integration_id: string
  calendar_provider: string
  calendar_id: string
  sync_enabled: boolean
  sync_status: string
  last_synced_at?: string
}

export default function CalendarIntegrationsPage() {
  const [integrations, setIntegrations] = useState<CalendarIntegration[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchIntegrations()
  }, [])

  async function fetchIntegrations() {
    try {
      const response = await fetch('/api/v1/sales/calendar/integrations')
      const data = await response.json()
      setIntegrations(data.integrations || [])
    } catch (error) {
      console.error('Error fetching calendar integrations:', error)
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Calendar Integrations</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Connect and manage calendar integrations</p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Connect Calendar
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {integrations.map((integration) => (
          <div key={integration.integration_id} className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-tv-text-primary capitalize">
                  {integration.calendar_provider}
                </h3>
                <p className="text-xs text-tv-text-secondary mt-1">Calendar ID: {integration.calendar_id}</p>
              </div>
              <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                integration.sync_status === 'active'
                  ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                  : 'bg-tv-accent-warning/10 text-tv-accent-warning'
              }`}>
                {integration.sync_status}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-tv-text-secondary">Sync Enabled:</span>
                <span className="text-tv-text-primary">{integration.sync_enabled ? 'Yes' : 'No'}</span>
              </div>
              {integration.last_synced_at && (
                <div className="flex justify-between">
                  <span className="text-tv-text-secondary">Last Synced:</span>
                  <span className="text-tv-text-primary">{new Date(integration.last_synced_at).toLocaleString()}</span>
                </div>
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-tv-border">
              <button className="text-tv-accent-primary hover:underline text-xs">
                Configure →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

