'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatDate } from '@/lib/utils/formatters'

interface ProvisioningExecution {
  execution_id: string
  workflow_id: string
  execution_status: string
  current_step: number
  started_at: string
  completed_at?: string
  execution_log: any[]
  sales_provisioning_workflows?: {
    workflow_name: string
    provisioning_steps: any[]
  }
}

interface Container {
  container_id: string
  container_name: string
  container_type: string
  status: string
  created_at: string
}

interface ImplementationTask {
  task_id: string
  task_name: string
  task_type: string
  status: string
  assigned_to?: string
  due_date?: string
  completed_at?: string
}

export default function TenantProvisioningPage() {
  const params = useParams()
  const tenantId = params.tenant_id as string

  const [execution, setExecution] = useState<ProvisioningExecution | null>(null)
  const [containers, setContainers] = useState<Container[]>([])
  const [tasks, setTasks] = useState<ImplementationTask[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (tenantId) {
      fetchData()
    }
  }, [tenantId])

  async function fetchData() {
    try {
      const response = await fetch(`/api/v1/sales/provisioning/status/${tenantId}`)
      const data = await response.json()
      setExecution(data.execution)
      setContainers(data.containers || [])
      setTasks(data.tasks || [])
    } catch (error) {
      console.error('Error fetching provisioning data:', error)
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
      <div className="flex items-center gap-4">
        <Link href="/sales/provisioning" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Provisioning Status</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Tenant ID: {tenantId}</p>
        </div>
      </div>

      {/* Execution Status */}
      {execution && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-tv-text-primary">
                {execution.sales_provisioning_workflows?.workflow_name || 'Provisioning'}
              </h2>
              <p className="text-sm text-tv-text-secondary mt-1">
                Step {execution.current_step} of {execution.sales_provisioning_workflows?.provisioning_steps?.length || 0}
              </p>
            </div>
            <span className={`inline-flex rounded-pill px-3 py-1 text-sm font-semibold ${
              execution.execution_status === 'completed'
                ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                : execution.execution_status === 'failed'
                ? 'bg-tv-accent-danger/10 text-tv-accent-danger'
                : execution.execution_status === 'running'
                ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                : 'bg-tv-accent-warning/10 text-tv-accent-warning'
            }`}>
              {execution.execution_status}
            </span>
          </div>
          <div className="text-xs text-tv-text-secondary">
            Started: {formatDate(execution.started_at)}
            {execution.completed_at && ` • Completed: ${formatDate(execution.completed_at)}`}
          </div>
        </div>
      )}

      {/* Containers */}
      {containers.length > 0 && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
          <div className="border-b border-tv-border px-6 py-4">
            <h2 className="text-lg font-semibold text-tv-text-primary">Containers</h2>
          </div>
          <div className="divide-y divide-tv-border">
            {containers.map((container) => (
              <div key={container.container_id} className="px-6 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-tv-text-primary">{container.container_name}</div>
                    <div className="text-xs text-tv-text-secondary mt-1">{container.container_type}</div>
                  </div>
                  <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                    container.status === 'running'
                      ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                      : container.status === 'stopped'
                      ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                      : 'bg-tv-accent-danger/10 text-tv-accent-danger'
                  }`}>
                    {container.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Implementation Tasks */}
      {tasks.length > 0 && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
          <div className="border-b border-tv-border px-6 py-4">
            <h2 className="text-lg font-semibold text-tv-text-primary">Implementation Tasks</h2>
          </div>
          <div className="divide-y divide-tv-border">
            {tasks.map((task) => (
              <div key={task.task_id} className="px-6 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-tv-text-primary">{task.task_name}</div>
                    <div className="text-xs text-tv-text-secondary mt-1">{task.task_type}</div>
                  </div>
                  <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                    task.status === 'completed'
                      ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                      : task.status === 'in_progress'
                      ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                      : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                  }`}>
                    {task.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

