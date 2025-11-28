'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils/formatters'

interface LLMPerformance {
  performance_id: string
  agent_id: string
  date: string
  conversations_started: number
  conversations_completed: number
  qualifications_achieved: number
  conversions_achieved: number
  total_tokens_used: number
  total_cost: number
  sales_llm_agents?: {
    agent_name: string
    agent_type: string
  }
}

export default function LLMPerformancePage() {
  const [performance, setPerformance] = useState<LLMPerformance[]>([])
  const [totals, setTotals] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPerformance()
  }, [])

  async function fetchPerformance() {
    try {
      const response = await fetch('/api/v1/sales/llm/performance')
      const data = await response.json()
      setPerformance(data.performance || [])
      setTotals(data.totals)
    } catch (error) {
      console.error('Error fetching performance:', error)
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
        <Link href="/sales/llm-agents" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">LLM Agent Performance</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Track agent effectiveness and costs</p>
        </div>
      </div>

      {/* Totals */}
      {totals && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Conversations Started
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
              {totals.conversations_started || 0}
            </div>
          </div>
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Qualifications
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
              {totals.qualifications_achieved || 0}
            </div>
          </div>
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Conversions
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-accent-primary">
              {totals.conversions_achieved || 0}
            </div>
          </div>
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Total Cost
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
              {formatCurrency(totals.total_cost || 0)}
            </div>
          </div>
        </div>
      )}

      {/* Performance Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Agent
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Started
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Completed
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Qualified
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Converted
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Cost
                </th>
              </tr>
            </thead>
            <tbody>
              {performance.length > 0 ? (
                performance.map((perf, idx) => (
                  <tr
                    key={perf.performance_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {perf.sales_llm_agents?.agent_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {perf.date}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {perf.conversations_started || 0}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {perf.conversations_completed || 0}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-accent-secondary">
                      {perf.qualifications_achieved || 0}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-accent-primary">
                      {perf.conversions_achieved || 0}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {formatCurrency(perf.total_cost || 0)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-6 text-center text-sm text-tv-text-secondary">
                    No performance data available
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

