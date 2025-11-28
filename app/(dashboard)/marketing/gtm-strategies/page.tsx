'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils/formatters'

interface GTMStrategy {
  strategy_id: string
  strategy_name: string
  strategy_type: string
  strategy_status: string
  start_date?: string
  end_date?: string
  current_phase?: string
  completion_percentage: number
  milestones_completed: number
  total_milestones: number
}

export default function GTMStrategiesPage() {
  const [strategies, setStrategies] = useState<GTMStrategy[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStrategies()
  }, [])

  async function fetchStrategies() {
    try {
      const response = await fetch('/api/v1/marketing/gtm-strategies')
      const data = await response.json()
      setStrategies(data.strategies || [])
    } catch (error) {
      console.error('Error fetching GTM strategies:', error)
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

  const active = strategies.filter(s => s.strategy_status === 'active').length
  const completed = strategies.filter(s => s.strategy_status === 'completed').length

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            GTM Strategies
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Go-to-market strategy execution and tracking
          </p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Create Strategy
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Active Strategies
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-primary">
            {active}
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
      </div>

      {/* Strategies Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {strategies.map((strategy) => (
          <div key={strategy.strategy_id} className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-tv-text-primary">{strategy.strategy_name}</h3>
                <p className="text-xs text-tv-text-secondary mt-1">{strategy.strategy_type}</p>
              </div>
              <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                strategy.strategy_status === 'active'
                  ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                  : strategy.strategy_status === 'completed'
                  ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                  : 'bg-tv-accent-warning/10 text-tv-accent-warning'
              }`}>
                {strategy.strategy_status}
              </span>
            </div>

            <div className="space-y-2 text-sm mb-4">
              {strategy.current_phase && (
                <div className="flex justify-between">
                  <span className="text-tv-text-secondary">Phase:</span>
                  <span className="text-tv-text-primary">{strategy.current_phase}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-tv-text-secondary">Progress:</span>
                <span className="text-tv-text-primary">
                  {strategy.milestones_completed} / {strategy.total_milestones} milestones
                </span>
              </div>
            </div>

            <div className="mb-4">
              <div className="w-full bg-tv-border rounded-full h-2">
                <div
                  className="bg-tv-accent-primary h-2 rounded-full transition-all"
                  style={{ width: `${strategy.completion_percentage || 0}%` }}
                />
              </div>
              <div className="text-xs text-tv-text-secondary mt-1 text-right">
                {Math.round(strategy.completion_percentage || 0)}% complete
              </div>
            </div>

            {strategy.start_date && (
              <div className="text-xs text-tv-text-secondary">
                {formatDate(strategy.start_date)}
                {strategy.end_date && ` - ${formatDate(strategy.end_date)}`}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

