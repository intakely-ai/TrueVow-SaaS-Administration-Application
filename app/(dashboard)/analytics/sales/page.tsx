'use client'

import Link from 'next/link'

interface SalesPerformance {
  repName: string
  totalLeads: number
  qualifiedLeads: number
  wonDeals: number
  lostDeals: number
  winRate: number
  totalRevenue: number
  avgDealValue: number
}

const MOCK_SALES_PERFORMANCE: SalesPerformance[] = [
  {
    repName: 'Alex Johnson',
    totalLeads: 45,
    qualifiedLeads: 32,
    wonDeals: 8,
    lostDeals: 5,
    winRate: 61.5,
    totalRevenue: 2320,
    avgDealValue: 290,
  },
  {
    repName: 'Sarah Chen',
    totalLeads: 38,
    qualifiedLeads: 28,
    wonDeals: 10,
    lostDeals: 3,
    winRate: 76.9,
    totalRevenue: 2900,
    avgDealValue: 290,
  },
  {
    repName: 'Michael Rodriguez',
    totalLeads: 52,
    qualifiedLeads: 38,
    wonDeals: 6,
    lostDeals: 8,
    winRate: 42.9,
    totalRevenue: 1740,
    avgDealValue: 290,
  },
]

export default function SalesAnalyticsPage() {
  const totalLeads = MOCK_SALES_PERFORMANCE.reduce((sum, s) => sum + s.totalLeads, 0)
  const totalWon = MOCK_SALES_PERFORMANCE.reduce((sum, s) => sum + s.wonDeals, 0)
  const totalRevenue = MOCK_SALES_PERFORMANCE.reduce((sum, s) => sum + s.totalRevenue, 0)
  const avgWinRate =
    MOCK_SALES_PERFORMANCE.reduce((sum, s) => sum + s.winRate, 0) / MOCK_SALES_PERFORMANCE.length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/analytics" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Analytics
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Sales</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Sales Performance</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Track sales performance, pipeline analytics, and win/loss analysis by sales rep.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            Export Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Leads</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalLeads.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Won Deals</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalWon.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Revenue</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">${totalRevenue.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Avg Win Rate</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{avgWinRate.toFixed(1)}%</p>
        </div>
      </div>

      {/* Sales Performance Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Sales Rep Performance</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Sales Rep</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Total Leads</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Qualified</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Won</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Lost</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Win Rate</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Total Revenue</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Avg Deal Value</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_SALES_PERFORMANCE.map((perf, idx) => {
                const winRateColor =
                  perf.winRate >= 70
                    ? 'text-emerald-300'
                    : perf.winRate >= 50
                    ? 'text-tv-accent-primary'
                    : perf.winRate >= 30
                    ? 'text-tv-accent-warning'
                    : 'text-red-300'
                return (
                  <tr
                    key={perf.repName}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{perf.repName}</td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {perf.totalLeads.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {perf.qualifiedLeads.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-300">
                      {perf.wonDeals.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-red-300">
                      {perf.lostDeals.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${winRateColor}`}>{perf.winRate.toFixed(1)}%</span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${perf.totalRevenue.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      ${perf.avgDealValue.toLocaleString()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

