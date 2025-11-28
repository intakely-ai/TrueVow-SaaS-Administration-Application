'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils/formatters'

// Note: This endpoint may need to be created
async function fetchTenants() {
  try {
    const response = await fetch('/api/v1/tenants')
    return await response.json()
  } catch {
    return { tenants: [] }
  }
}

interface OnboardingProgress {
  progress_id: string
  tenant_id: string
  template_id: string
  total_steps: number
  completed_steps: number
  progress_percentage: number
  current_step: number
  started_at: string
  completed_at?: string
  core_tenants?: {
    firm_name: string
  }
  sales_onboarding_templates?: {
    template_name: string
  }
}

export default function OnboardingPage() {
  const [progresses, setProgresses] = useState<OnboardingProgress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProgresses()
  }, [])

  async function fetchProgresses() {
    try {
      // Get all tenants and their onboarding progress
      const tenants = await fetchTenants()

      const progressPromises = tenants.tenants?.map(async (tenant: any) => {
        try {
          const progressResponse = await fetch(`/api/v1/sales/onboarding/progress/${tenant.tenant_id}`)
          const progressData = await progressResponse.json()
          return progressData.progress ? {
            ...progressData.progress,
            core_tenants: { firm_name: tenant.firm_name }
          } : null
        } catch {
          return null
        }
      }) || []

      const progressResults = await Promise.all(progressPromises)
      setProgresses(progressResults.filter(p => p !== null))
    } catch (error) {
      console.error('Error fetching onboarding progress:', error)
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

  const inProgress = progresses.filter(p => !p.completed_at).length
  const completed = progresses.filter(p => p.completed_at).length

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Onboarding Management
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Track and manage tenant onboarding progress
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/sales/onboarding/templates"
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Templates
          </Link>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Start Onboarding
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            In Progress
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {inProgress}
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

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {progresses.length}
          </div>
        </div>
      </div>

      {/* Progress Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Tenant
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Template
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Progress
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Steps
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Started
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {progresses.length > 0 ? (
                progresses.map((progress, idx) => (
                  <tr
                    key={progress.progress_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {progress.core_tenants?.firm_name || progress.tenant_id}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {progress.sales_onboarding_templates?.template_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-tv-border rounded-full h-2">
                          <div
                            className="bg-tv-accent-primary h-2 rounded-full"
                            style={{ width: `${progress.progress_percentage || 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-tv-text-secondary">
                          {Math.round(progress.progress_percentage || 0)}%
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {progress.completed_steps} / {progress.total_steps}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(progress.started_at)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <Link
                        href={`/sales/onboarding/${progress.tenant_id}`}
                        className="text-tv-accent-primary hover:underline text-xs"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                  >
                    No onboarding in progress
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

