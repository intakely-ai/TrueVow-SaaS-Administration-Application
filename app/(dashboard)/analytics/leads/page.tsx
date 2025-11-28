'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface LeadSource {
  source: string
  totalLeads: number
  qualifiedLeads: number
  convertedLeads: number
  conversionRate: number
  revenue: number
}

export default function LeadsAnalyticsPage() {
  const [sources, setSources] = useState<LeadSource[]>([])
  const [summary, setSummary] = useState({
    totalLeads: 0,
    qualifiedLeads: 0,
    convertedLeads: 0,
    totalRevenue: 0,
    qualificationRate: 0,
    conversionRate: 0,
  })
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState('30')

  useEffect(() => {
    fetchLeadMetrics()
  }, [dateRange])

  async function fetchLeadMetrics() {
    try {
      setLoading(true)
      const end = new Date()
      const start = new Date(end.getTime() - parseInt(dateRange) * 24 * 60 * 60 * 1000)

      const params = new URLSearchParams({
        start_date: start.toISOString().split('T')[0],
        end_date: end.toISOString().split('T')[0],
      })

      const response = await fetch(`/api/v1/analytics/leads?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch lead metrics')

      const data = await response.json()
      setSources(data.sources || [])
      setSummary(data.summary || summary)
    } catch (error: any) {
      console.error('Error fetching lead metrics:', error)
      setSources([])
      setSummary({
        totalLeads: 0,
        qualifiedLeads: 0,
        convertedLeads: 0,
        totalRevenue: 0,
        qualificationRate: 0,
        conversionRate: 0,
      })
    } finally {
      setLoading(false)
    }
  }

  async function handleExport() {
    try {
      // TODO: Implement export functionality
      alert('Exporting lead metrics...')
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
            <span className="text-xs font-medium text-tv-text-primary">Leads</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Lead Analytics</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Analyze lead sources, conversion funnels, and lead quality metrics.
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
          <p className="text-sm text-tv-text-secondary">Loading lead metrics...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Total Leads</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.totalLeads.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Qualified Leads</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.qualifiedLeads.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                {summary.qualificationRate.toFixed(1)}% qualification rate
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Converted Leads</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {summary.convertedLeads.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                {summary.conversionRate.toFixed(1)}% conversion
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Total Revenue</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                ${summary.totalRevenue.toLocaleString()}
              </p>
            </div>
          </div>

      {/* Lead Sources Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Lead Source Performance</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Source</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Total Leads</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Qualified</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Converted</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Conversion Rate</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {sources.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-tv-text-secondary">
                    No lead metrics found for the selected period.
                  </td>
                </tr>
              ) : (
                sources.map((source, idx) => {
                const conversionColor =
                  source.conversionRate >= 15
                    ? 'text-emerald-300'
                    : source.conversionRate >= 10
                    ? 'text-tv-accent-primary'
                    : source.conversionRate >= 5
                    ? 'text-tv-accent-warning'
                    : 'text-red-300'
                return (
                  <tr
                    key={source.source}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{source.source}</td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {source.totalLeads.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {source.qualifiedLeads.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {source.convertedLeads.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${conversionColor}`}>
                        {source.conversionRate.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${source.revenue.toLocaleString()}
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

