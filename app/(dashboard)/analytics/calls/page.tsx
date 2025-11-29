'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface CallMetric {
  date: string
  totalCalls: number
  successfulCalls: number
  failedCalls: number
  avgLatency: number
  avgDuration: number
}

export default function CallsAnalyticsPage() {
  const [metrics, setMetrics] = useState<CallMetric[]>([])
  const [summary, setSummary] = useState({
    totalCalls: 0,
    successfulCalls: 0,
    failedCalls: 0,
    successRate: 0,
    avgLatency: 0,
    avgDuration: 0,
  })
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState('30')

  useEffect(() => {
    fetchCallMetrics()
  }, [dateRange])

  async function fetchCallMetrics() {
    try {
      setLoading(true)
      const end = new Date()
      const start = new Date(end.getTime() - parseInt(dateRange) * 24 * 60 * 60 * 1000)

      const params = new URLSearchParams({
        start_date: start.toISOString().split('T')[0],
        end_date: end.toISOString().split('T')[0],
      })

      const response = await fetch(`/api/v1/analytics/calls?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch call metrics')

      const data = await response.json()
      setMetrics(data.metrics || [])
      setSummary(data.summary || summary)
    } catch (error: any) {
      console.error('Error fetching call metrics:', error)
      // Fallback to empty data
      setMetrics([])
      setSummary({
        totalCalls: 0,
        successfulCalls: 0,
        failedCalls: 0,
        successRate: 0,
        avgLatency: 0,
        avgDuration: 0,
      })
    } finally {
      setLoading(false)
    }
  }

  async function handleExport() {
    try {
      // TODO: Implement export functionality
      alert('Exporting call metrics...')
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
            <span className="text-xs font-medium text-tv-text-primary">Calls</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Call Analytics</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor call volume, success rates, latency metrics, and call quality for intake operations.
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
          <p className="text-sm text-tv-text-secondary">Loading call metrics...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Total Calls</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.totalCalls.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Success Rate</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.successRate.toFixed(1)}%
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                {summary.successfulCalls.toLocaleString()} successful
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Avg Latency</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.avgLatency.toFixed(0)}ms
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">Target: &lt;550ms</p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Failed Calls</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.failedCalls.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                {summary.totalCalls > 0
                  ? ((summary.failedCalls / summary.totalCalls) * 100).toFixed(1)
                  : '0.0'}
                % failure rate
              </p>
            </div>
          </div>

      {/* Call Metrics Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Daily Call Metrics</h2>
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
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Total Calls</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Successful</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Failed</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Success Rate</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Avg Latency</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Avg Duration</th>
              </tr>
            </thead>
            <tbody>
              {metrics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-tv-text-secondary">
                    No call metrics found for the selected period.
                  </td>
                </tr>
              ) : (
                metrics.map((metric, idx) => {
                const daySuccessRate = metric.totalCalls > 0 
                  ? (metric.successfulCalls / metric.totalCalls) * 100 
                  : 0
                const latencyColor = metric.avgLatency < 550 ? 'text-emerald-300' : 'text-tv-accent-warning'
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
                      {metric.totalCalls.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-300">
                      {metric.successfulCalls.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-red-300">
                      {metric.failedCalls.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {daySuccessRate.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${latencyColor}`}>{metric.avgLatency}ms</span>
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {metric.avgDuration}s
                    </td>
                  </tr>
                )
              })
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  )
}

