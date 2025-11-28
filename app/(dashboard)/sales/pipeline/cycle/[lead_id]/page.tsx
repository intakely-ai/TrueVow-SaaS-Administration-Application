'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatDate } from '@/lib/utils/formatters'

interface CycleTracking {
  cycle_id: string
  lead_id: string
  current_stage_id: string
  stage_duration_days: number
  is_stuck: boolean
  stage_transitions: any[]
  leads?: {
    firm_name: string
    contact_name: string
  }
  sales_pipeline_stages?: {
    stage_name: string
    expected_duration_days?: number
  }
}

export default function CycleTrackingPage() {
  const params = useParams()
  const leadId = params.lead_id as string

  const [cycle, setCycle] = useState<CycleTracking | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (leadId) {
      fetchCycle()
    }
  }, [leadId])

  async function fetchCycle() {
    try {
      const response = await fetch(`/api/v1/sales/pipeline/cycle/${leadId}`)
      const data = await response.json()
      setCycle(data.cycle)
    } catch (error) {
      console.error('Error fetching cycle tracking:', error)
    } finally {
      setLoading(false)
    }
  }

  async function advanceStage() {
    if (!cycle) return
    // This would need the stages list to select next stage
    // For now, just show the functionality
    alert('Advance to next stage functionality would go here')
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

  if (!cycle) {
    return (
      <div className="text-center py-12">
        <p className="text-tv-text-secondary">No cycle tracking found</p>
        <Link href="/sales/pipeline" className="text-tv-accent-primary hover:underline mt-4 inline-block">
          ← Back to Pipeline
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/sales/pipeline" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Cycle Tracking</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            {cycle.leads?.firm_name || 'Lead'} - {cycle.sales_pipeline_stages?.stage_name || 'Current Stage'}
          </p>
        </div>
      </div>

      {/* Current Status */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Current Stage
            </div>
            <div className="mt-2 text-lg font-semibold text-tv-text-primary">
              {cycle.sales_pipeline_stages?.stage_name || 'N/A'}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Days in Stage
            </div>
            <div className={`mt-2 text-lg font-semibold ${cycle.is_stuck ? 'text-tv-accent-danger' : 'text-tv-text-primary'}`}>
              {cycle.stage_duration_days} days
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Status
            </div>
            <div className="mt-2">
              <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                cycle.is_stuck
                  ? 'bg-tv-accent-danger/10 text-tv-accent-danger'
                  : 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
              }`}>
                {cycle.is_stuck ? 'Stuck' : 'On Track'}
              </span>
            </div>
          </div>
        </div>
        {cycle.sales_pipeline_stages?.expected_duration_days && (
          <div className="mt-4 text-xs text-tv-text-secondary">
            Expected Duration: {cycle.sales_pipeline_stages.expected_duration_days} days
            {cycle.is_stuck && (
              <span className="text-tv-accent-danger ml-2">
                ({cycle.stage_duration_days - cycle.sales_pipeline_stages.expected_duration_days} days overdue)
              </span>
            )}
          </div>
        )}
      </div>

      {/* Stage Transitions */}
      {cycle.stage_transitions && cycle.stage_transitions.length > 0 && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
          <div className="border-b border-tv-border px-6 py-4">
            <h2 className="text-lg font-semibold text-tv-text-primary">Stage History</h2>
          </div>
          <div className="divide-y divide-tv-border">
            {cycle.stage_transitions.map((transition: any, idx: number) => (
              <div key={idx} className="px-6 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-tv-text-primary">
                      {transition.from || 'Start'} → {transition.to || 'Current'}
                    </div>
                    {transition.reason && (
                      <p className="text-xs text-tv-text-secondary mt-1">{transition.reason}</p>
                    )}
                  </div>
                  <div className="text-xs text-tv-text-secondary">
                    {transition.at ? formatDate(transition.at) : 'N/A'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={advanceStage}
          className="rounded-pill bg-tv-accent-primary px-6 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#7a3dff]"
        >
          Advance to Next Stage
        </button>
      </div>
    </div>
  )
}

