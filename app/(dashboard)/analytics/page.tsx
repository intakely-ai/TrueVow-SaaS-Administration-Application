'use client'

import { useMemo, useState, useEffect } from 'react'

type UsageModule = 'all' | 'intake' | 'draft' | 'settle' | 'connect'

interface UsageEventRow {
  tenantId: string
  tenantName: string
  eventType: string
  module: Exclude<UsageModule, 'all'>
  createdAt: string
}

// Removed mock data - now fetched from API

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AnalyticsPage() {
  const [activeModule, setActiveModule] = useState<UsageModule>('all')
  const [events, setEvents] = useState<UsageEventRow[]>([])
  const [loading, setLoading] = useState(true)
  const [aggregates, setAggregates] = useState({
    totalEvents: 0,
    uniqueTenants: 0,
    eventsByType: {} as Record<string, number>,
  })

  // Fetch usage events from API
  useEffect(() => {
    async function fetchUsageEvents() {
      try {
        setLoading(true)
        const params = new URLSearchParams()
        if (activeModule !== 'all') {
          params.append('module', activeModule)
        }
        
        const response = await fetch(`/api/v1/analytics/usage-events?${params.toString()}`)
        if (!response.ok) throw new Error('Failed to fetch usage events')
        
        const data = await response.json()
        setEvents(data.events || [])
        setAggregates(data.aggregates || {
          totalEvents: 0,
          uniqueTenants: 0,
          eventsByType: {},
        })
      } catch (error: any) {
        console.error('Error fetching usage events:', error)
        // Fallback to empty array on error
        setEvents([])
        setAggregates({
          totalEvents: 0,
          uniqueTenants: 0,
          eventsByType: {},
        })
      } finally {
        setLoading(false)
      }
    }

    fetchUsageEvents()
  }, [activeModule])

  const filteredEvents = useMemo(
    () =>
      activeModule === 'all'
        ? events
        : events.filter((e) => e.module === activeModule),
    [activeModule, events],
  )

  const totalEvents = aggregates.totalEvents || filteredEvents.length
  const uniqueTenants = aggregates.uniqueTenants || new Set(filteredEvents.map((m) => m.tenantId)).size
  const eventsByType = aggregates.eventsByType || filteredEvents.reduce<Record<string, number>>((acc, event) => {
    acc[event.eventType] = (acc[event.eventType] || 0) + 1
    return acc
  }, {})

  return (
    <div className="relative space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Analytics</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Usage metrics and system analytics across all tenants and modules.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {(['all', 'intake', 'draft', 'settle', 'connect'] as UsageModule[]).map((module) => {
            const label =
              module === 'all'
                ? 'All modules'
                : module === 'intake'
                ? 'Intake'
                : module === 'draft'
                ? 'Draft'
                : module === 'settle'
                ? 'Settle'
                : 'Connect'
            const isActive = activeModule === module
            return (
              <button
                key={module}
                type="button"
                onClick={() => setActiveModule(module)}
                className={`rounded-pill border px-3 py-1.5 font-medium transition-colors ${
                  isActive
                    ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                    : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-tv-bg-primary/80 backdrop-blur-sm z-50">
          <div className="flex flex-col items-center gap-2">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-tv-accent-primary border-t-transparent" />
            <p className="text-sm text-tv-text-secondary">Loading analytics data...</p>
          </div>
        </div>
      )}

      {!loading && (
        <>
      {/* Top stats row */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Total events
            </span>
            <span className="rounded-pill bg-tv-accent-primary/10 px-2 py-0.5 text-[10px] font-medium text-tv-accent-primary">
              Platform
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">{totalEvents}</div>
          <div className="mt-3 h-2 rounded-full bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary" />
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Active tenants
            </span>
            <span className="rounded-pill bg-tv-accent-secondary/10 px-2 py-0.5 text-[10px] font-medium text-tv-accent-secondary">
              Last 30 days
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {uniqueTenants}
          </div>
          <div className="mt-3 flex gap-1">
            <div className="h-2 flex-1 rounded-full bg-tv-accent-secondary/70" />
            <div className="h-2 flex-1 rounded-full bg-tv-accent-primary/40" />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Event types
            </span>
            <span className="rounded-pill bg-tv-bg-primary px-2 py-0.5 text-[10px] font-medium text-tv-text-secondary">
              Categorized
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {Object.keys(eventsByType).length}
          </div>
          <p className="mt-2 text-[11px] text-tv-text-secondary">
            Distinct event types tracked across the tenant apps.
          </p>
        </div>

        <div className="rounded-lg border border-tv-border bg-gradient-to-br from-tv-accent-primary/20 to-tv-accent-primary/5 p-4 shadow-sm">
          <div className="text-sm font-semibold text-tv-text-primary">
            Activity heatmap
          </div>
          <p className="mt-1 text-xs text-tv-text-secondary">
            Use events to understand when tenants are most active.
          </p>
          <div className="mt-4 h-16 rounded-md bg-gradient-to-r from-tv-accent-secondary/40 via-tv-accent-primary/40 to-tv-accent-warning/40" />
        </div>
      </section>

      {/* Events by type + filters */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
          <div className="flex flex-col gap-3 border-b border-tv-border pb-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-tv-text-primary">Events by type</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Distribution of usage events across key workflows.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] text-tv-text-secondary">
              <span>Filtering by module: </span>
              <span className="rounded-pill bg-tv-bg-primary px-2 py-[2px] font-medium text-tv-text-primary">
                {activeModule === 'all'
                  ? 'All'
                  : activeModule.charAt(0).toUpperCase() + activeModule.slice(1)}
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {Object.entries(eventsByType).map(([type, count]) => (
              <div
                key={type}
                className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-sm transition-colors hover:bg-tv-accent-primary/5"
              >
                <div>
                  <p className="font-medium text-tv-text-primary">{type}</p>
                  <p className="mt-1 text-[11px] text-tv-text-secondary">
                    Events triggered across all tenants.
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-semibold text-tv-text-primary">{count}</p>
                </div>
              </div>
            ))}
            {Object.keys(eventsByType).length === 0 && (
              <p className="col-span-2 text-sm text-tv-text-secondary">
                No events found for the selected filters.
              </p>
            )}
          </div>
        </div>

        {/* Side card placeholder for future chart/map */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-tv-text-primary">Activity snapshot</h2>
          <p className="mt-1 text-xs text-tv-text-secondary">
            Use this area for a secondary chart or geographic breakdown when ready.
          </p>
          <div className="mt-4 h-40 rounded-lg bg-gradient-to-br from-tv-accent-primary/10 via-tv-accent-secondary/10 to-tv-accent-warning/10" />
        </div>
      </section>

      {/* Recent events table */}
      <section className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-tv-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-tv-text-primary">Recent events</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Latest usage across tenants, limited to the most recent 20 events.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
              All
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
              Intake
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
              Billing
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Tenant
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Event type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Date
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.length > 0 ? (
                filteredEvents.slice(0, 20).map((event, index) => (
                  <tr
                    key={index}
                    className={
                      'border-t border-tv-border transition-colors hover:bg-tv-accent-primary/5'
                    }
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {event.tenantName}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {event.eventType}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(event.createdAt)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={3}
                    className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                  >
                    No events found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}
    </div>
  )
}
