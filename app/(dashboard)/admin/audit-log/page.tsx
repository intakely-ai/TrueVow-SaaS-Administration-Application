'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils/formatters'

interface AuditLogEntry {
  log_id: string
  event_type: string
  event_category: string
  actor_type: string
  actor_email?: string
  actor_ip?: string
  target_type?: string
  target_id?: string
  tenant_id?: string
  old_value?: any
  new_value?: any
  created_at: string
}

const EVENT_CATEGORIES = [
  'authentication',
  'tenant_management',
  'billing',
  'subscription',
  'security',
  'configuration',
  'data_access',
]

const ACTOR_TYPES = ['system_admin', 'tenant_user', 'api', 'automated_job']

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    event_category: '',
    actor_type: '',
    actor_email: '',
    target_type: '',
    tenant_id: '',
    start_date: '',
    end_date: '',
    search: '',
  })
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 50

  useEffect(() => {
    fetchLogs()
  }, [filters, page])

  async function fetchLogs() {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== '')),
      })

      const response = await fetch(`/api/v1/admin/audit-log?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch audit logs')
      const data = await response.json()
      setLogs(data.logs || [])
      setTotal(data.total || 0)
    } catch (error: any) {
      console.error('Error fetching audit logs:', error)
    } finally {
      setLoading(false)
    }
  }

  function handleExport(format: 'csv' | 'json') {
    const params = new URLSearchParams({
      ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== '')),
      format,
    })

    window.open(`/api/v1/admin/audit-log/export?${params.toString()}`, '_blank')
  }

  function handleResetFilters() {
    setFilters({
      event_category: '',
      actor_type: '',
      actor_email: '',
      target_type: '',
      tenant_id: '',
      start_date: '',
      end_date: '',
      search: '',
    })
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Audit Log</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Comprehensive audit trail for compliance and security monitoring.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleExport('csv')}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Export CSV
          </button>
          <button
            onClick={() => handleExport('json')}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Export JSON
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4">
          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-1 block">
              Event Category
            </label>
            <select
              value={filters.event_category}
              onChange={(e) => setFilters({ ...filters, event_category: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-1 block">Actor Type</label>
            <select
              value={filters.actor_type}
              onChange={(e) => setFilters({ ...filters, actor_type: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            >
              <option value="">All Actors</option>
              {ACTOR_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-1 block">Actor Email</label>
            <input
              type="text"
              value={filters.actor_email}
              onChange={(e) => setFilters({ ...filters, actor_email: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              placeholder="admin@truevow.com"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-1 block">Target Type</label>
            <input
              type="text"
              value={filters.target_type}
              onChange={(e) => setFilters({ ...filters, target_type: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              placeholder="tenant, user, etc."
            />
          </div>

          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-1 block">Tenant ID</label>
            <input
              type="text"
              value={filters.tenant_id}
              onChange={(e) => setFilters({ ...filters, tenant_id: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              placeholder="UUID"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-1 block">Start Date</label>
            <input
              type="date"
              value={filters.start_date}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-1 block">End Date</label>
            <input
              type="date"
              value={filters.end_date}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-1 block">Search</label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              placeholder="Search event type..."
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={handleResetFilters}
            className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <p className="text-sm text-tv-text-secondary">Loading audit logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-tv-text-secondary">No audit logs found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-tv-bg-primary border-b border-tv-border">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Timestamp</th>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Event</th>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Category</th>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Actor</th>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Target</th>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tv-border">
                  {logs.map((log) => (
                    <tr key={log.log_id} className="hover:bg-tv-bg-primary transition-colors">
                      <td className="px-4 py-3 text-tv-text-secondary">
                        {formatDate(log.created_at, { includeTime: true })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-tv-text-primary">{log.event_type}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-pill bg-tv-bg-primary px-2 py-1 text-[11px] font-semibold text-tv-text-secondary">
                          {log.event_category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-tv-text-primary">{log.actor_type}</p>
                          {log.actor_email && (
                            <p className="text-tv-text-secondary text-[11px]">{log.actor_email}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {log.target_type && (
                          <div>
                            <p className="text-tv-text-primary">{log.target_type}</p>
                            {log.target_id && (
                              <p className="text-tv-text-secondary text-[11px] font-mono">
                                {log.target_id.substring(0, 8)}...
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-tv-text-secondary text-[11px] font-mono">
                        {log.actor_ip || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-tv-border bg-tv-bg-primary px-4 py-3">
              <p className="text-xs text-tv-text-secondary">
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} entries
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page * limit >= total}
                  className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

