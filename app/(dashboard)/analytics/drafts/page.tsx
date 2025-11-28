'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface DraftMetric {
  date: string
  totalDrafts: number
  completed: number
  inProgress: number
}

interface TemplateUsage {
  name: string
  count: number
}

export default function DraftsAnalyticsPage() {
  const [metrics, setMetrics] = useState<DraftMetric[]>([])
  const [templates, setTemplates] = useState<TemplateUsage[]>([])
  const [summary, setSummary] = useState({
    totalDrafts: 0,
    completed: 0,
    inProgress: 0,
    completionRate: 0,
  })
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState('30')

  useEffect(() => {
    fetchDraftMetrics()
  }, [dateRange])

  async function fetchDraftMetrics() {
    try {
      setLoading(true)
      const end = new Date()
      const start = new Date(end.getTime() - parseInt(dateRange) * 24 * 60 * 60 * 1000)

      const params = new URLSearchParams({
        start_date: start.toISOString().split('T')[0],
        end_date: end.toISOString().split('T')[0],
      })

      const response = await fetch(`/api/v1/analytics/drafts?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch draft metrics')

      const data = await response.json()
      setMetrics(data.metrics || [])
      setTemplates(data.templates || [])
      setSummary(data.summary || summary)
    } catch (error: any) {
      console.error('Error fetching draft metrics:', error)
      setMetrics([])
      setTemplates([])
      setSummary({
        totalDrafts: 0,
        completed: 0,
        inProgress: 0,
        completionRate: 0,
      })
    } finally {
      setLoading(false)
    }
  }

  async function handleExport() {
    try {
      // TODO: Implement export functionality
      alert('Exporting draft metrics...')
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/analytics" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Analytics
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Drafts</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Draft Module Analytics</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Track document generation, template usage, and draft completion rates.
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary focus:outline-none"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
          <button
            onClick={handleExport}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            Export Report
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-8">
          <p className="text-sm text-tv-text-secondary">Loading draft metrics...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Total Drafts</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.totalDrafts.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Completed</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.completed.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                {summary.completionRate.toFixed(1)}% completion rate
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">In Progress</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.inProgress.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Templates Used</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{templates.length}</p>
            </div>
          </div>

          {/* Daily Metrics Table */}
          {metrics.length > 0 && (
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-tv-text-primary">Daily Draft Metrics</h2>
                <div className="flex gap-2">
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    Filter
                  </button>
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    Export
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead className="bg-tv-bg-primary/60">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Date</th>
                      <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Total Drafts</th>
                      <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Completed</th>
                      <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">In Progress</th>
                      <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Completion Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.map((metric, idx) => {
                      const completionRate =
                        metric.totalDrafts > 0 ? (metric.completed / metric.totalDrafts) * 100 : 0
                      return (
                        <tr
                          key={metric.date}
                          className={`border-t border-tv-border ${
                            idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                          } hover:bg-tv-bg-secondary`}
                        >
                          <td className="px-4 py-3 font-medium text-tv-text-primary">
                            {new Date(metric.date).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-right text-tv-text-secondary">
                            {metric.totalDrafts.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-emerald-300">
                            {metric.completed.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right text-tv-text-secondary">
                            {metric.inProgress.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                            {completionRate.toFixed(1)}%
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Template Usage */}
          {templates.length > 0 && (
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Template Usage</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead className="bg-tv-bg-primary/60">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Template</th>
                      <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Usage Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {templates.map((template, idx) => (
                      <tr
                        key={template.name}
                        className={`border-t border-tv-border ${
                          idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                        } hover:bg-tv-bg-secondary`}
                      >
                        <td className="px-4 py-3 font-medium text-tv-text-primary">{template.name}</td>
                        <td className="px-4 py-3 text-right text-tv-text-secondary">
                          {template.count.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {metrics.length === 0 && (
            <div className="rounded-lg border border-tv-accent-primary/30 bg-tv-accent-primary/10 p-8 text-center">
              <div className="mx-auto max-w-md">
                <span className="text-4xl">📝</span>
                <h3 className="mt-4 text-lg font-semibold text-tv-text-primary">No Draft Metrics Available</h3>
                <p className="mt-2 text-sm text-tv-text-secondary">
                  No draft metrics found for the selected period. Draft analytics will appear here once documents are generated.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

