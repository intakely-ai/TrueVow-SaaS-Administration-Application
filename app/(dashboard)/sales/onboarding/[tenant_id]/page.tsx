'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatDate } from '@/lib/utils/formatters'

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
  sales_onboarding_templates?: {
    template_name: string
  }
}

interface OnboardingTask {
  task_id: string
  step_number: number
  task_name: string
  task_description?: string
  task_type: string
  status: string
  due_date?: string
  completed_at?: string
}

export default function TenantOnboardingPage() {
  const params = useParams()
  const tenantId = params.tenant_id as string

  const [progress, setProgress] = useState<OnboardingProgress | null>(null)
  const [tasks, setTasks] = useState<OnboardingTask[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (tenantId) {
      fetchData()
    }
  }, [tenantId])

  async function fetchData() {
    try {
      const response = await fetch(`/api/v1/sales/onboarding/progress/${tenantId}`)
      const data = await response.json()
      setProgress(data.progress)
      setTasks(data.tasks || [])
    } catch (error) {
      console.error('Error fetching onboarding data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function updateTask(taskId: string, status: string) {
    try {
      await fetch(`/api/v1/sales/onboarding/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      fetchData()
    } catch (error) {
      console.error('Error updating task:', error)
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

  if (!progress) {
    return (
      <div className="text-center py-12">
        <p className="text-tv-text-secondary">No onboarding in progress</p>
        <Link href="/sales/onboarding" className="text-tv-accent-primary hover:underline mt-4 inline-block">
          ← Back to Onboarding
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/sales/onboarding" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Onboarding Progress</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            {progress.sales_onboarding_templates?.template_name || 'Onboarding'}
          </p>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-tv-text-primary">Overall Progress</h2>
            <p className="text-sm text-tv-text-secondary mt-1">
              {progress.completed_steps} of {progress.total_steps} steps completed
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-semibold text-tv-accent-primary">
              {Math.round(progress.progress_percentage || 0)}%
            </div>
          </div>
        </div>
        <div className="w-full bg-tv-border rounded-full h-3">
          <div
            className="bg-tv-accent-primary h-3 rounded-full transition-all"
            style={{ width: `${progress.progress_percentage || 0}%` }}
          />
        </div>
        <div className="mt-4 text-xs text-tv-text-secondary">
          Started: {formatDate(progress.started_at)}
          {progress.completed_at && ` • Completed: ${formatDate(progress.completed_at)}`}
        </div>
      </div>

      {/* Tasks List */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="border-b border-tv-border px-6 py-4">
          <h2 className="text-lg font-semibold text-tv-text-primary">Onboarding Tasks</h2>
        </div>
        <div className="divide-y divide-tv-border">
          {tasks.map((task) => (
            <div key={task.task_id} className="px-6 py-4 hover:bg-tv-bg-primary transition-colors">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-tv-text-secondary">
                      Step {task.step_number}
                    </span>
                    <h3 className="text-sm font-semibold text-tv-text-primary">{task.task_name}</h3>
                  </div>
                  {task.task_description && (
                    <p className="text-xs text-tv-text-secondary mt-1">{task.task_description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-xs text-tv-text-secondary">
                    <span>Type: {task.task_type}</span>
                    {task.due_date && <span>Due: {formatDate(task.due_date)}</span>}
                    {task.completed_at && <span>Completed: {formatDate(task.completed_at)}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                    task.status === 'completed'
                      ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                      : task.status === 'in_progress'
                      ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                      : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                  }`}>
                    {task.status}
                  </span>
                  {task.status !== 'completed' && (
                    <button
                      onClick={() => updateTask(task.task_id, 'completed')}
                      className="rounded-pill bg-tv-accent-primary px-3 py-1 text-xs font-medium text-white hover:bg-[#7a3dff]"
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

