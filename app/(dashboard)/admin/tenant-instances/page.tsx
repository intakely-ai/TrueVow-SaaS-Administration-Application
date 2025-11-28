'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils/formatters'
import Link from 'next/link'

interface TenantInstance {
  tenant_id: string
  firm_name: string
  firm_slug: string
  account_status: string
  tenant_database_url: string
  tenant_database_region?: string
  tenant_database_size_gb: number
  tenant_database_connection_limit: number
  onboarding_completed: boolean
  onboarding_step?: string
  activated_at?: string
  created_at: string
  health_status?: 'healthy' | 'degraded' | 'down'
  last_health_check?: string
}

const STATUS_COLORS = {
  onboarding: 'bg-blue-500/10 text-blue-300',
  trial: 'bg-purple-500/10 text-purple-300',
  active: 'bg-emerald-500/10 text-emerald-300',
  suspended: 'bg-red-500/10 text-red-300',
  cancelled: 'bg-gray-500/10 text-gray-300',
  churned: 'bg-orange-500/10 text-orange-300',
  archived: 'bg-gray-500/10 text-gray-300',
}

const HEALTH_COLORS = {
  healthy: 'bg-emerald-500/10 text-emerald-300',
  degraded: 'bg-yellow-500/10 text-yellow-300',
  down: 'bg-red-500/10 text-red-300',
}

export default function TenantInstancesPage() {
  const [instances, setInstances] = useState<TenantInstance[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchInstances()
  }, [filterStatus])

  async function fetchInstances() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filterStatus) params.set('status', filterStatus)

      const response = await fetch(`/api/v1/admin/tenant-instances?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch tenant instances')
      const data = await response.json()
      setInstances(data.instances || [])
    } catch (error: any) {
      console.error('Error fetching tenant instances:', error)
    } finally {
      setLoading(false)
    }
  }

  async function checkHealth(tenantId: string) {
    try {
      const response = await fetch(`/api/v1/admin/tenant-instances/${tenantId}/health`, {
        method: 'POST',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to check health')
      }

      fetchInstances()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  const filteredInstances = instances.filter((instance) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        instance.firm_name.toLowerCase().includes(query) ||
        instance.firm_slug.toLowerCase().includes(query) ||
        instance.tenant_id.toLowerCase().includes(query)
      )
    }
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Tenant App Instances</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            View provisioning status and health of all tenant application instances.
          </p>
        </div>
        <button
          onClick={fetchInstances}
          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
        >
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by firm name, slug, or tenant ID..."
            className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilterStatus('')}
            className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
              filterStatus === ''
                ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
                : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
            }`}
          >
            All Statuses
          </button>
          {Object.keys(STATUS_COLORS).map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors capitalize ${
                filterStatus === status
                  ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Instances Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <p className="text-sm text-tv-text-secondary">Loading tenant instances...</p>
          </div>
        ) : filteredInstances.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-tv-text-secondary">No tenant instances found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-tv-bg-primary border-b border-tv-border">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Firm Name</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Health</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Database</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Onboarding</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Created</th>
                  <th className="px-4 py-3 text-right font-semibold text-tv-text-primary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tv-border">
                {filteredInstances.map((instance) => (
                  <tr key={instance.tenant_id} className="hover:bg-tv-bg-primary transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <Link
                          href={`/tenants/${instance.tenant_id}`}
                          className="font-medium text-tv-text-primary hover:text-tv-accent-primary"
                        >
                          {instance.firm_name}
                        </Link>
                        <p className="text-tv-text-secondary text-[11px] font-mono">{instance.firm_slug}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold capitalize ${
                          STATUS_COLORS[instance.account_status as keyof typeof STATUS_COLORS] ||
                          'bg-tv-bg-primary text-tv-text-secondary'
                        }`}
                      >
                        {instance.account_status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {instance.health_status ? (
                        <div>
                          <span
                            className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold ${
                              HEALTH_COLORS[instance.health_status]
                            }`}
                          >
                            {instance.health_status.toUpperCase()}
                          </span>
                          {instance.last_health_check && (
                            <p className="text-tv-text-secondary text-[10px] mt-1">
                              {formatDate(instance.last_health_check, { includeTime: true })}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-tv-text-secondary text-[11px]">Not checked</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-tv-text-secondary text-[11px]">
                        <p>{instance.tenant_database_region || 'N/A'}</p>
                        <p>{instance.tenant_database_size_gb.toFixed(2)} GB</p>
                        <p>{instance.tenant_database_connection_limit} connections</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <span
                          className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold ${
                            instance.onboarding_completed
                              ? 'bg-emerald-500/10 text-emerald-300'
                              : 'bg-yellow-500/10 text-yellow-300'
                          }`}
                        >
                          {instance.onboarding_completed ? 'Complete' : 'In Progress'}
                        </span>
                        {instance.onboarding_step && (
                          <p className="text-tv-text-secondary text-[10px] mt-1 capitalize">
                            {instance.onboarding_step.replace('_', ' ')}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary text-[11px]">
                      {formatDate(instance.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => checkHealth(instance.tenant_id)}
                          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                        >
                          Check Health
                        </button>
                        <Link
                          href={`/tenants/${instance.tenant_id}`}
                          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                        >
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
