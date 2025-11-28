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

interface ProvisioningExecution {
  execution_id: string
  tenant_id: string
  workflow_id: string
  execution_status: string
  started_at: string
  completed_at?: string
  current_step: number
  core_tenants?: {
    firm_name: string
  }
  sales_provisioning_workflows?: {
    workflow_name: string
  }
}

export default function ProvisioningPage() {
  const [executions, setExecutions] = useState<ProvisioningExecution[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchExecutions()
  }, [])

  async function fetchExecutions() {
    try {
      // Get all tenants and their provisioning status
      const tenants = await fetchTenants()

      const executionPromises = tenants.tenants?.map(async (tenant: any) => {
        try {
          const statusResponse = await fetch(`/api/v1/sales/provisioning/status/${tenant.tenant_id}`)
          const statusData = await statusResponse.json()
          return statusData.execution ? {
            ...statusData.execution,
            core_tenants: { firm_name: tenant.firm_name }
          } : null
        } catch {
          return null
        }
      }) || []

      const executionResults = await Promise.all(executionPromises)
      setExecutions(executionResults.filter(e => e !== null))
    } catch (error) {
      console.error('Error fetching provisioning executions:', error)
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

  const pending = executions.filter(e => e.execution_status === 'pending').length
  const running = executions.filter(e => e.execution_status === 'running').length
  const completed = executions.filter(e => e.execution_status === 'completed').length
  const failed = executions.filter(e => e.execution_status === 'failed').length

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Provisioning Management
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor and manage tenant provisioning and container deployment
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/sales/provisioning/workflows"
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Workflows
          </Link>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Start Provisioning
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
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
            Running
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-primary">
            {running}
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
            Failed
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-danger">
            {failed}
          </div>
        </div>
      </div>

      {/* Executions Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Tenant
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Workflow
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Step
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
              {executions.length > 0 ? (
                executions.map((execution, idx) => (
                  <tr
                    key={execution.execution_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {execution.core_tenants?.firm_name || execution.tenant_id}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {execution.sales_provisioning_workflows?.workflow_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span
                        className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                          execution.execution_status === 'completed'
                            ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                            : execution.execution_status === 'failed'
                            ? 'bg-tv-accent-danger/10 text-tv-accent-danger'
                            : execution.execution_status === 'running'
                            ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                            : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                        }`}
                      >
                        {execution.execution_status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      Step {execution.current_step}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(execution.started_at)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <Link
                        href={`/sales/provisioning/${execution.tenant_id}`}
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
                    No provisioning executions found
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

