'use client'

import { useEffect, useState } from 'react'
import { formatDate } from '@/lib/utils/formatters'

interface FreeAllocation {
  allocation_id: string
  tenant_id: string
  allocation_type: string
  total_allocated: number
  used_count: number
  remaining_count: number
  period_start_date: string
  period_end_date?: string
  is_active: boolean
  trial_days?: number
}

export default function FreeAllocationsPage() {
  const [allocations, setAllocations] = useState<FreeAllocation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAllocations()
  }, [])

  async function fetchAllocations() {
    try {
      const response = await fetch('/api/v1/billing/free-allocations?is_active=true')
      const data = await response.json()
      setAllocations(data.allocations || [])
    } catch (error) {
      console.error('Error fetching free allocations:', error)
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

  const totalAllocated = allocations.reduce((sum, a) => sum + a.total_allocated, 0)
  const totalUsed = allocations.reduce((sum, a) => sum + a.used_count, 0)
  const totalRemaining = allocations.reduce((sum, a) => sum + a.remaining_count, 0)

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Free Booking Allocations
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage free booking allocations (11 free bookings, Founding Member monthly, trial periods)
          </p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Create Allocation
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total Allocated
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {totalAllocated}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Used
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {totalUsed}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Remaining
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
            {totalRemaining}
          </div>
        </div>
      </div>

      {/* Allocations Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Tenant
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Allocated
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Used
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Remaining
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Period
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {allocations.length > 0 ? (
                allocations.map((allocation, idx) => (
                  <tr
                    key={allocation.allocation_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {allocation.tenant_id.substring(0, 8)}...
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {allocation.allocation_type.replace('_', ' ')}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {allocation.total_allocated}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {allocation.used_count}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-accent-secondary">
                      {allocation.remaining_count}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(allocation.period_start_date)}
                      {allocation.period_end_date && ` - ${formatDate(allocation.period_end_date)}`}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        allocation.is_active
                          ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                          : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                      }`}>
                        {allocation.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-6 text-center text-sm text-tv-text-secondary">
                    No free allocations found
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

