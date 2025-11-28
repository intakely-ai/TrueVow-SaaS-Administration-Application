'use client'

import Link from 'next/link'

interface RevenueMetric {
  period: string
  mrr: number
  newRevenue: number
  churnedRevenue: number
  netRevenue: number
  churnRate: number
  customerCount: number
}

const MOCK_REVENUE_METRICS: RevenueMetric[] = [
  {
    period: '2025-01',
    mrr: 10440,
    newRevenue: 2320,
    churnedRevenue: 0,
    netRevenue: 2320,
    churnRate: 0,
    customerCount: 36,
  },
  {
    period: '2024-12',
    mrr: 8120,
    newRevenue: 1740,
    churnedRevenue: 290,
    netRevenue: 1450,
    churnRate: 3.6,
    customerCount: 28,
  },
  {
    period: '2024-11',
    mrr: 6670,
    newRevenue: 2900,
    churnedRevenue: 0,
    netRevenue: 2900,
    churnRate: 0,
    customerCount: 23,
  },
]

export default function BillingAnalyticsPage() {
  const currentMRR = MOCK_REVENUE_METRICS[0].mrr
  const avgChurnRate =
    MOCK_REVENUE_METRICS.reduce((sum, m) => sum + m.churnRate, 0) / MOCK_REVENUE_METRICS.length
  const totalCustomers = MOCK_REVENUE_METRICS[0].customerCount
  const totalNewRevenue = MOCK_REVENUE_METRICS.reduce((sum, m) => sum + m.newRevenue, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/analytics" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Analytics
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Billing</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Billing Analytics</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor revenue analytics, MRR trends, churn analysis, and billing health metrics.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 12 months
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            Export Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Current MRR</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">${currentMRR.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Customers</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalCustomers}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Avg Churn Rate</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{avgChurnRate.toFixed(1)}%</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">New Revenue (3mo)</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">${totalNewRevenue.toLocaleString()}</p>
        </div>
      </div>

      {/* Revenue Metrics Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Monthly Revenue Trends</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Period</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">MRR</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">New Revenue</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Churned Revenue</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Net Revenue</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Churn Rate</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Customers</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_REVENUE_METRICS.map((metric, idx) => {
                const churnColor =
                  metric.churnRate === 0
                    ? 'text-emerald-300'
                    : metric.churnRate < 2
                    ? 'text-tv-accent-primary'
                    : metric.churnRate < 5
                    ? 'text-tv-accent-warning'
                    : 'text-red-300'
                return (
                  <tr
                    key={metric.period}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{metric.period}</td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${metric.mrr.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-300">
                      ${metric.newRevenue.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-red-300">
                      ${metric.churnedRevenue.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${metric.netRevenue.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${churnColor}`}>{metric.churnRate.toFixed(1)}%</span>
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {metric.customerCount}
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

