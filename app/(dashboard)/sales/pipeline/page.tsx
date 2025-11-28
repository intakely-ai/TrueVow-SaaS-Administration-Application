'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface PipelineStage {
  stage_id: string
  stage_name: string
  stage_code: string
  display_order: number
  is_terminal: boolean
  expected_duration_days?: number
  is_active: boolean
}

interface CycleTracking {
  cycle_id: string
  lead_id: string
  current_stage_id: string
  stage_duration_days: number
  is_stuck: boolean
  leads?: {
    firm_name: string
    contact_name: string
    pipeline_stage: string
  }
  sales_pipeline_stages?: {
    stage_name: string
    expected_duration_days?: number
  }
}

export default function SalesPipelinePage() {
  const [stages, setStages] = useState<PipelineStage[]>([])
  const [stuckLeads, setStuckLeads] = useState<CycleTracking[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      const [stagesResponse, stuckResponse] = await Promise.all([
        fetch('/api/v1/sales/pipeline/stages?is_active=true'),
        fetch('/api/v1/sales/pipeline/stuck')
      ])

      const stagesData = await stagesResponse.json()
      const stuckData = await stuckResponse.json()

      setStages(stagesData.stages || [])
      setStuckLeads(stuckData.stuck_leads || [])
    } catch (error) {
      console.error('Error fetching pipeline data:', error)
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
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Sales Pipeline
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage sales pipeline stages and track lead progression
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/sales/pipeline/automation"
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Automation Rules
          </Link>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Add Stage
          </button>
        </div>
      </div>

      {/* Pipeline Stages */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="border-b border-tv-border px-6 py-4">
          <h2 className="text-lg font-semibold text-tv-text-primary">Pipeline Stages</h2>
          <p className="mt-1 text-xs text-tv-text-secondary">
            Configure your sales pipeline stages
          </p>
        </div>
        <div className="p-6">
          <div className="flex gap-4 overflow-x-auto pb-4">
            {stages.map((stage) => (
              <div
                key={stage.stage_id}
                className={`flex-shrink-0 rounded-lg border p-4 min-w-[200px] ${
                  stage.is_terminal
                    ? 'border-tv-accent-secondary bg-tv-accent-secondary/10'
                    : 'border-tv-border bg-tv-bg-primary'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-tv-text-primary">{stage.stage_name}</h3>
                  {stage.is_terminal && (
                    <span className="text-xs text-tv-accent-secondary">Terminal</span>
                  )}
                </div>
                {stage.expected_duration_days && (
                  <p className="text-xs text-tv-text-secondary">
                    Expected: {stage.expected_duration_days} days
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stuck Leads */}
      {stuckLeads.length > 0 && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
          <div className="border-b border-tv-border px-6 py-4">
            <h2 className="text-lg font-semibold text-tv-accent-warning">
              Stuck Leads ({stuckLeads.length})
            </h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Leads that have exceeded expected duration in their current stage
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-t border-tv-border text-sm">
              <thead className="bg-tv-bg-secondary">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Lead
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Current Stage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Days in Stage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Expected
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Overdue
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {stuckLeads.map((cycle, idx) => (
                  <tr
                    key={cycle.cycle_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {cycle.leads?.firm_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {cycle.sales_pipeline_stages?.stage_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {cycle.stage_duration_days} days
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {cycle.sales_pipeline_stages?.expected_duration_days || 'N/A'} days
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-accent-danger">
                      {cycle.sales_pipeline_stages?.expected_duration_days
                        ? `${cycle.stage_duration_days - cycle.sales_pipeline_stages.expected_duration_days} days`
                        : 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <Link
                        href={`/sales/pipeline/cycle/${cycle.lead_id}`}
                        className="text-tv-accent-primary hover:underline text-xs"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

