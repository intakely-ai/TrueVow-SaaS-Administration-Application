'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils/formatters'

interface HealthCheck {
  check_id: string
  check_name: string
  check_type: 'database' | 'api' | 'service' | 'integration' | 'scheduled_job'
  status: 'healthy' | 'degraded' | 'down' | 'maintenance'
  response_time_ms?: number
  error_count: number
  details?: any
  error_message?: string
  checked_at: string
}

const CHECK_TYPES = ['database', 'api', 'service', 'integration', 'scheduled_job']
const STATUS_COLORS = {
  healthy: 'bg-emerald-500/10 text-emerald-300',
  degraded: 'bg-yellow-500/10 text-yellow-300',
  down: 'bg-red-500/10 text-red-300',
  maintenance: 'bg-gray-500/10 text-gray-300',
}

export default function SystemHealthPage() {
  const [checks, setChecks] = useState<HealthCheck[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedType, setSelectedType] = useState<string>('')
  const [autoRefresh, setAutoRefresh] = useState(true)

  useEffect(() => {
    fetchHealthChecks()
    if (autoRefresh) {
      const interval = setInterval(fetchHealthChecks, 30000) // Refresh every 30s
      return () => clearInterval(interval)
    }
  }, [selectedType, autoRefresh])

  async function fetchHealthChecks() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (selectedType) params.set('check_type', selectedType)

      const response = await fetch(`/api/v1/admin/health?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch health checks')
      const data = await response.json()
      setChecks(data.checks || [])
    } catch (error: any) {
      console.error('Error fetching health checks:', error)
    } finally {
      setLoading(false)
    }
  }

  async function runHealthCheck(checkName?: string) {
    try {
      const response = await fetch('/api/v1/admin/health/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ check_name: checkName }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to run health check')
      }

      fetchHealthChecks()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  // Group checks by type
  const checksByType = checks.reduce((acc, check) => {
    if (!acc[check.check_type]) {
      acc[check.check_type] = []
    }
    acc[check.check_type].push(check)
    return acc
  }, {} as Record<string, HealthCheck[]>)

  // Get latest check for each check_name
  const latestChecks = Object.values(checksByType).flat().reduce((acc, check) => {
    const existing = acc.find((c) => c.check_name === check.check_name)
    if (!existing || new Date(check.checked_at) > new Date(existing.checked_at)) {
      return [...acc.filter((c) => c.check_name !== check.check_name), check]
    }
    return acc
  }, [] as HealthCheck[])

  const overallStatus = latestChecks.length > 0
    ? latestChecks.some((c) => c.status === 'down')
      ? 'down'
      : latestChecks.some((c) => c.status === 'degraded')
      ? 'degraded'
      : 'healthy'
    : 'unknown'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">System Health Checks</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor subsystem health status and performance metrics.
          </p>
        </div>
        <div className="flex gap-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
            />
            <span className="text-xs font-medium text-tv-text-primary">Auto-refresh</span>
          </label>
          <button
            onClick={() => runHealthCheck()}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            Run All Checks
          </button>
        </div>
      </div>

      {/* Overall Status */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-tv-text-secondary mb-1">Overall System Status</p>
            <p className="text-2xl font-semibold text-tv-text-primary capitalize">{overallStatus}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="text-xs font-medium text-tv-text-secondary">Healthy</p>
              <p className="text-lg font-semibold text-emerald-300">
                {latestChecks.filter((c) => c.status === 'healthy').length}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs font-medium text-tv-text-secondary">Degraded</p>
              <p className="text-lg font-semibold text-yellow-300">
                {latestChecks.filter((c) => c.status === 'degraded').length}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs font-medium text-tv-text-secondary">Down</p>
              <p className="text-lg font-semibold text-red-300">
                {latestChecks.filter((c) => c.status === 'down').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <button
          onClick={() => setSelectedType('')}
          className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
            selectedType === ''
              ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All Types
        </button>
        {CHECK_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => setSelectedType(type)}
            className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedType === type
                ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
                : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
            }`}
          >
            {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Health Checks by Type */}
      {loading ? (
        <div className="flex items-center justify-center p-8">
          <p className="text-sm text-tv-text-secondary">Loading health checks...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {CHECK_TYPES.filter((type) => !selectedType || selectedType === type).map((type) => {
            const typeChecks = latestChecks.filter((c) => c.check_type === type)
            if (typeChecks.length === 0) return null

            return (
              <div key={type} className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
                <h2 className="text-sm font-semibold text-tv-text-primary mb-3 capitalize">
                  {type.replace('_', ' ')}
                </h2>
                <div className="space-y-2">
                  {typeChecks.map((check) => (
                    <div
                      key={check.check_id}
                      className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary p-3"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span
                            className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold ${STATUS_COLORS[check.status]}`}
                          >
                            {check.status.toUpperCase()}
                          </span>
                          <span className="font-medium text-tv-text-primary">{check.check_name}</span>
                        </div>
                        <div className="mt-2 flex gap-4 text-xs text-tv-text-secondary">
                          {check.response_time_ms != null && typeof check.response_time_ms === 'number' && (
                            <span>Response: {check.response_time_ms}ms</span>
                          )}
                          {check.error_count > 0 && (
                            <span className="text-tv-accent-danger">Errors: {check.error_count}</span>
                          )}
                          <span>Last checked: {formatDate(check.checked_at, { includeTime: true })}</span>
                        </div>
                        {check.error_message && (
                          <div className="mt-2 rounded-md bg-tv-accent-danger/10 p-2">
                            <p className="text-xs text-tv-accent-danger">{check.error_message}</p>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => runHealthCheck(check.check_name)}
                        className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                      >
                        Re-check
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

