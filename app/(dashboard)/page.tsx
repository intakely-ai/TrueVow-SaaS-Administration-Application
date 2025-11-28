'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { TenantGrowthChart } from '@/components/charts/TenantGrowthChart'
import { formatCurrency } from '@/lib/utils/formatters'

interface DashboardMetric {
  label: string
  value: string | number
  change?: string
  trend?: 'up' | 'down' | 'neutral'
  icon: string
  color: string
}

interface ComplianceMetric {
  label: string
  status: 'compliant' | 'warning' | 'at_risk'
  value: string
  description: string
}

interface DashboardData {
  metrics: {
    activeTenants: number
    totalTenants: number
    monthlyRevenue: number
    annualRevenue: number
    mrrChange: string
    mrrTrend: 'up' | 'down' | 'neutral'
    totalBookings: number
    totalCalls: number
  }
  growth: {
    data: Array<{ month: string; count: number }>
  }
  alerts: {
    expiringTrials: Array<{ tenant_id: string; firm_name: string; days_remaining: number }>
    pastDueSubscriptions: Array<{ tenant_id: string; firm_name: string }>
  }
  recentActivity: {
    newTenants: Array<{ tenant_id: string; firm_name: string; created_at: string; status: string }>
  }
}

const MOCK_COMPLIANCE_METRICS: ComplianceMetric[] = [
  {
    label: 'TCPA Compliance',
    status: 'compliant',
    value: '100%',
    description: 'All tenants have valid TCPA consent',
  },
  {
    label: 'HIPAA Redaction',
    status: 'compliant',
    value: 'Enabled',
    description: 'Medical data redaction active for all tenants',
  },
  {
    label: 'Bar Compliance',
    status: 'warning',
    value: '2 Pending',
    description: '2 tenants need UPL disclaimer updates',
  },
  {
    label: 'Data Retention',
    status: 'compliant',
    value: 'Compliant',
    description: 'All data retention policies met',
  },
]

export default function DashboardPage() {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    performance: true,
    compliance: true,
    recentActivity: false,
  })
  const [activeSecondaryNav, setActiveSecondaryNav] = useState<'overview' | 'performance' | 'compliance'>('overview')
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  async function fetchDashboardData() {
    try {
      setLoading(true)
      const response = await fetch('/api/v1/dashboard/overview')
      if (!response.ok) throw new Error('Failed to fetch dashboard data')
      const data = await response.json()
      setDashboardData(data)
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }))
  }

  // Build metrics array from real data
  const metrics: DashboardMetric[] = dashboardData ? [
    {
      label: 'Active Tenants',
      value: dashboardData.metrics.activeTenants,
      change: dashboardData.metrics.totalTenants > 0 
        ? `+${Math.round((dashboardData.metrics.activeTenants / dashboardData.metrics.totalTenants) * 100)}%`
        : '0%',
      trend: 'up',
      icon: '🏢',
      color: 'emerald',
    },
    {
      label: 'Total Bookings',
      value: dashboardData.metrics.totalBookings.toLocaleString(),
      change: '+8%', // TODO: Calculate from previous month
      trend: 'up',
      icon: '📅',
      color: 'blue',
    },
    {
      label: 'Monthly Revenue',
      value: formatCurrency(dashboardData.metrics.monthlyRevenue),
      change: `${dashboardData.metrics.mrrTrend === 'up' ? '+' : ''}${dashboardData.metrics.mrrChange}%`,
      trend: dashboardData.metrics.mrrTrend,
      icon: '💰',
      color: 'purple',
    },
    {
      label: 'System Uptime',
      value: '99.9%',
      change: '0%',
      trend: 'neutral',
      icon: '⚡',
      color: 'green',
    },
  ] : []

  return (
    <div className="space-y-6">
      {/* Header with Secondary Navigation */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="text-2xl font-semibold text-tv-text-primary">Dashboard</h1>
            <p className="mt-1 text-sm text-tv-text-secondary">
              Overview of platform health, performance, and compliance metrics.
            </p>
          </div>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
              Last 30 days
            </button>
            <Link
              href="/analytics"
              className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
            >
              View Analytics
            </Link>
          </div>
        </div>

        {/* Secondary Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-tv-border pb-2">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'performance', label: 'Performance' },
            { id: 'compliance', label: 'Compliance' },
          ].map((nav) => (
            <button
              key={nav.id}
              onClick={() => setActiveSecondaryNav(nav.id as any)}
              className={`inline-flex items-center rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeSecondaryNav === nav.id
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {activeSecondaryNav === 'overview' && (
        <>
          {/* Top Metrics Row */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {loading ? (
              <div className="col-span-4 flex items-center justify-center p-8">
                <p className="text-sm text-tv-text-secondary">Loading dashboard data...</p>
              </div>
            ) : metrics.length > 0 ? (
              metrics.map((metric) => {
              const trendColor =
                metric.trend === 'up'
                  ? 'text-emerald-300'
                  : metric.trend === 'down'
                  ? 'text-tv-accent-danger'
                  : 'text-tv-text-secondary'
              const iconBgColor =
                metric.color === 'emerald'
                  ? 'bg-emerald-500/10'
                  : metric.color === 'blue'
                  ? 'bg-blue-500/10'
                  : metric.color === 'purple'
                  ? 'bg-tv-accent-primary/10'
                  : 'bg-green-500/10'
              return (
                <div
                  key={metric.label}
                  className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="text-xs font-medium text-tv-text-secondary">{metric.label}</p>
                      <div className="mt-2 flex items-baseline gap-2">
                        <p className="text-2xl font-semibold text-tv-text-primary">{metric.value}</p>
                        {metric.change && (
                          <span className={`text-xs font-medium ${trendColor}`}>
                            {metric.trend === 'up' && '↑'} {metric.change}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className={`rounded-full ${iconBgColor} p-3`}>
                      <span className="text-2xl">{metric.icon}</span>
                    </div>
                  </div>
                </div>
              )
            })) : (
              <div className="col-span-4 text-center p-8">
                <p className="text-sm text-tv-text-secondary">No data available</p>
              </div>
            )}
          </div>

          {/* Churn Risk Alerts */}
          {dashboardData && (dashboardData.alerts.expiringTrials.length > 0 || dashboardData.alerts.pastDueSubscriptions.length > 0) && (
            <div className="rounded-lg border border-tv-accent-warning/20 bg-tv-accent-warning/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">⚠️</span>
                <h3 className="text-sm font-semibold text-tv-text-primary">Churn Risk Alerts</h3>
              </div>
              {dashboardData.alerts.expiringTrials.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs font-medium text-tv-text-secondary mb-1">
                    Trials Expiring Soon ({dashboardData.alerts.expiringTrials.length}):
                  </p>
                  <div className="space-y-1">
                    {dashboardData.alerts.expiringTrials.map((trial) => (
                      <div key={trial.tenant_id} className="text-xs text-tv-text-primary">
                        <Link href={`/tenants/${trial.tenant_id}`} className="hover:underline">
                          {trial.firm_name}
                        </Link>
                        {' '}— {trial.days_remaining} day{trial.days_remaining !== 1 ? 's' : ''} remaining
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {dashboardData.alerts.pastDueSubscriptions.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs font-medium text-tv-text-secondary mb-1">
                    Past Due Subscriptions ({dashboardData.alerts.pastDueSubscriptions.length}):
                  </p>
                  <div className="space-y-1">
                    {dashboardData.alerts.pastDueSubscriptions.map((sub) => (
                      <div key={sub.tenant_id} className="text-xs text-tv-text-primary">
                        <Link href={`/tenants/${sub.tenant_id}`} className="hover:underline">
                          {sub.firm_name}
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Expandable Performance Section */}
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft">
            <button
              onClick={() => toggleSection('performance')}
              className="flex w-full items-center justify-between p-4 text-left"
            >
              <div>
                <h2 className="text-lg font-semibold text-tv-text-primary">Performance Metrics</h2>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  System performance, response times, and usage statistics.
                </p>
              </div>
              <span className="text-tv-text-secondary">
                {expandedSections.performance ? '▼' : '▶'}
              </span>
            </button>
            {expandedSections.performance && (
              <div className="border-t border-tv-border p-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Tenant Growth Chart */}
                  <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-tv-text-primary">Tenant Growth</h3>
                        <p className="mt-1 text-[11px] text-tv-text-secondary">
                          Trend over the last 7 months
                        </p>
                      </div>
                      <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                        Month ▾
                      </button>
                    </div>
                    <div className="h-48">
                      <TenantGrowthChart data={dashboardData?.growth.data || []} />
                    </div>
                  </div>

                  {/* System Health */}
                  <div className="space-y-4">
                    <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                      <h3 className="text-sm font-semibold text-tv-text-primary">System Health</h3>
                      <div className="mt-4 space-y-3">
                        {[
                          { label: 'API Response Time', value: '145ms', status: 'good' },
                          { label: 'Database Queries', value: '23ms avg', status: 'good' },
                          { label: 'Active Connections', value: '1,247', status: 'good' },
                          { label: 'Error Rate', value: '0.02%', status: 'good' },
                        ].map((item) => (
                          <div key={item.label} className="flex items-center justify-between text-xs">
                            <span className="text-tv-text-secondary">{item.label}</span>
                            <span className="font-medium text-tv-text-primary">{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Expandable Compliance Section */}
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft">
            <button
              onClick={() => toggleSection('compliance')}
              className="flex w-full items-center justify-between p-4 text-left"
            >
              <div>
                <h2 className="text-lg font-semibold text-tv-text-primary">Compliance Status</h2>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  TCPA, HIPAA, and Bar compliance monitoring.
                </p>
              </div>
              <span className="text-tv-text-secondary">
                {expandedSections.compliance ? '▼' : '▶'}
              </span>
            </button>
            {expandedSections.compliance && (
              <div className="border-t border-tv-border p-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {MOCK_COMPLIANCE_METRICS.map((metric) => {
                    const statusColor =
                      metric.status === 'compliant'
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : metric.status === 'warning'
                        ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                        : 'bg-tv-accent-danger/10 text-tv-accent-danger'
                    return (
                      <div
                        key={metric.label}
                        className="rounded-lg border border-tv-border bg-tv-bg-primary p-4"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-semibold text-tv-text-primary">{metric.label}</h3>
                          <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                            {metric.status === 'compliant' ? '✓' : metric.status === 'warning' ? '⚠' : '✗'}
                          </span>
                        </div>
                        <p className="mt-2 text-lg font-semibold text-tv-text-primary">{metric.value}</p>
                        <p className="mt-1 text-[11px] text-tv-text-secondary">{metric.description}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">Quick Actions</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Shortcuts for the most important admin workflows.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <Link
                href="/leads"
                className="flex items-center gap-3 rounded-lg border border-tv-border bg-tv-bg-primary p-4 text-sm text-tv-text-secondary transition-colors hover:bg-tv-bg-secondary hover:text-tv-text-primary"
              >
                <span className="text-xl">🧭</span>
                <div>
                  <p className="font-medium">Review Leads</p>
                  <p className="text-[11px] text-tv-text-secondary">View new leads & pipeline</p>
                </div>
              </Link>
              <Link
                href="/billing"
                className="flex items-center gap-3 rounded-lg border border-tv-border bg-tv-bg-primary p-4 text-sm text-tv-text-secondary transition-colors hover:bg-tv-bg-secondary hover:text-tv-text-primary"
              >
                <span className="text-xl">💳</span>
                <div>
                  <p className="font-medium">Billing</p>
                  <p className="text-[11px] text-tv-text-secondary">Check overdue invoices</p>
                </div>
              </Link>
              <Link
                href="/tenants"
                className="flex items-center gap-3 rounded-lg border border-tv-border bg-tv-bg-primary p-4 text-sm text-tv-text-secondary transition-colors hover:bg-tv-bg-secondary hover:text-tv-text-primary"
              >
                <span className="text-xl">🏢</span>
                <div>
                  <p className="font-medium">Tenants</p>
                  <p className="text-[11px] text-tv-text-secondary">Manage law firm tenants</p>
                </div>
              </Link>
            </div>
          </div>
        </>
      )}

      {/* Performance Tab */}
      {activeSecondaryNav === 'performance' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">Performance Analytics</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Detailed performance metrics and system health indicators.
            </p>
            <div className="mt-6 h-64 rounded-lg border border-tv-border bg-tv-bg-primary p-4">
              <TenantGrowthChart data={dashboardData?.growth.data || []} />
            </div>
          </div>
        </div>
      )}

      {/* Compliance Tab */}
      {activeSecondaryNav === 'compliance' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">Compliance Dashboard</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Monitor TCPA, HIPAA, and Bar compliance across all tenants.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {MOCK_COMPLIANCE_METRICS.map((metric) => {
                const statusColor =
                  metric.status === 'compliant'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : metric.status === 'warning'
                    ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                    : 'bg-tv-accent-danger/10 text-tv-accent-danger'
                return (
                  <div
                    key={metric.label}
                    className="rounded-lg border border-tv-border bg-tv-bg-primary p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-tv-text-primary">{metric.label}</h3>
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {metric.status === 'compliant' ? '✓' : metric.status === 'warning' ? '⚠' : '✗'}
                      </span>
                    </div>
                    <p className="mt-2 text-lg font-semibold text-tv-text-primary">{metric.value}</p>
                    <p className="mt-1 text-[11px] text-tv-text-secondary">{metric.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
