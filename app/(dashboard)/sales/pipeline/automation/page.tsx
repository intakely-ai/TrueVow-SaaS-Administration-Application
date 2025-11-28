'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface StageAutomation {
  automation_id: string
  from_stage_id: string
  to_stage_id: string
  trigger_condition: any
  action_type: string
  action_config: any
  is_active: boolean
  from_stage?: {
    stage_name: string
  }
  to_stage?: {
    stage_name: string
  }
}

export default function PipelineAutomationPage() {
  const [automations, setAutomations] = useState<StageAutomation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAutomations()
  }, [])

  async function fetchAutomations() {
    try {
      const response = await fetch('/api/v1/sales/pipeline/automation')
      const data = await response.json()
      setAutomations(data.automations || [])
    } catch (error) {
      console.error('Error fetching automations:', error)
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
          <h1 className="text-2xl font-semibold text-tv-text-primary">Pipeline Automation</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Configure automated stage transitions and actions</p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Create Automation Rule
        </button>
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  From Stage
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  To Stage
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Action Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {automations.length > 0 ? (
                automations.map((automation, idx) => (
                  <tr
                    key={automation.automation_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {automation.from_stage?.stage_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {automation.to_stage?.stage_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {automation.action_type.replace('_', ' ')}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        automation.is_active
                          ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                          : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                      }`}>
                        {automation.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <button className="text-tv-accent-primary hover:underline text-xs">
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-sm text-tv-text-secondary">
                    No automation rules configured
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

