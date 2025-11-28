'use client'

import Link from 'next/link'

interface TenantHealth {
  tenantId: string
  firmName: string
  healthScore: number
  status: 'healthy' | 'at_risk' | 'critical'
  mrr: number
  churnRisk: number
  lastActivity: string
  onboardingComplete: boolean
  supportTickets: number
  npsScore?: number
}

const MOCK_TENANT_HEALTH: TenantHealth[] = [
  {
    tenantId: 'tenant-1',
    firmName: 'Metro Legal Services',
    healthScore: 85,
    status: 'healthy',
    mrr: 3000,
    churnRisk: 5,
    lastActivity: '2025-01-18',
    onboardingComplete: true,
    supportTickets: 2,
    npsScore: 8,
  },
  {
    tenantId: 'tenant-2',
    firmName: 'Coastal Law Firm',
    healthScore: 45,
    status: 'at_risk',
    mrr: 2200,
    churnRisk: 65,
    lastActivity: '2024-12-15',
    onboardingComplete: true,
    supportTickets: 8,
    npsScore: 4,
  },
  {
    tenantId: 'tenant-3',
    firmName: 'Summit Injury Law',
    healthScore: 92,
    status: 'healthy',
    mrr: 4800,
    churnRisk: 2,
    lastActivity: '2025-01-19',
    onboardingComplete: true,
    supportTickets: 0,
    npsScore: 9,
  },
]

export default function CustomerSuccessPage() {
  const healthyTenants = MOCK_TENANT_HEALTH.filter((t) => t.status === 'healthy').length
  const atRiskTenants = MOCK_TENANT_HEALTH.filter((t) => t.status === 'at_risk').length
  const criticalTenants = MOCK_TENANT_HEALTH.filter((t) => t.status === 'critical').length
  const avgHealthScore =
    MOCK_TENANT_HEALTH.reduce((sum, t) => sum + t.healthScore, 0) / MOCK_TENANT_HEALTH.length
  const totalMRR = MOCK_TENANT_HEALTH.reduce((sum, t) => sum + t.mrr, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Customer Success</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor tenant health scores, retention metrics, and customer success indicators.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            Generate Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Avg Health Score</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{avgHealthScore.toFixed(0)}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Healthy Tenants</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{healthyTenants}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">At Risk</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{atRiskTenants}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total MRR</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">${totalMRR.toLocaleString()}</p>
        </div>
      </div>

      {/* Tenant Health Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Tenant Health Overview</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Firm Name</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Health Score</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">MRR</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Churn Risk</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Support Tickets</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">NPS</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Last Activity</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_TENANT_HEALTH.map((tenant, idx) => {
                const statusColor =
                  tenant.status === 'healthy'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : tenant.status === 'at_risk'
                    ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                    : 'bg-red-500/10 text-red-300'
                const healthColor =
                  tenant.healthScore >= 80
                    ? 'text-emerald-300'
                    : tenant.healthScore >= 60
                    ? 'text-tv-accent-primary'
                    : 'text-tv-accent-warning'
                const churnColor =
                  tenant.churnRisk < 20
                    ? 'text-emerald-300'
                    : tenant.churnRisk < 50
                    ? 'text-tv-accent-primary'
                    : 'text-tv-accent-warning'
                return (
                  <tr
                    key={tenant.tenantId}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{tenant.firmName}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold ${healthColor}`}>{tenant.healthScore}</span>
                        <div className="h-2 w-16 rounded-full bg-tv-bg-primary">
                          <div
                            className={`h-2 rounded-full ${
                              tenant.healthScore >= 80
                                ? 'bg-emerald-500'
                                : tenant.healthScore >= 60
                                ? 'bg-tv-accent-primary'
                                : 'bg-tv-accent-warning'
                            }`}
                            style={{ width: `${tenant.healthScore}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {tenant.status === 'at_risk' ? 'At Risk' : tenant.status.charAt(0).toUpperCase() + tenant.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${tenant.mrr.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${churnColor}`}>{tenant.churnRisk}%</span>
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{tenant.supportTickets}</td>
                    <td className="px-4 py-3 text-right">
                      {tenant.npsScore ? (
                        <span className="font-medium text-tv-text-primary">{tenant.npsScore}/10</span>
                      ) : (
                        <span className="text-tv-text-secondary/50">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(tenant.lastActivity).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/tenants/${tenant.tenantId}`}
                        className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                      >
                        View
                      </Link>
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
