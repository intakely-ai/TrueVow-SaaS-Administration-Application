'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

type TenantStatus = 'onboarding' | 'trial' | 'active' | 'at_risk' | 'suspended' | 'cancelled'
type BillingStatus = 'trialing' | 'active' | 'past_due' | 'canceled'
type ProvisioningStatus = 'pending' | 'active' | 'failed'

interface TenantOverviewRow {
  tenantId: string
  firmName: string
  firmSlug: string
  primaryContactEmail: string
  accountStatus: TenantStatus
  region: string
  practiceAreas: string[]
  createdAt: string
  onboardingStep: number
  onboardingTotalSteps: number
  onboardingElapsedMinutes: number
  planName: string
  planSlug: string
  billingStatus: BillingStatus
  actualPriceMonthly: number
  currentMonthCalls: number
  currentMonthBookings: number
  provisioningStatus: ProvisioningStatus
  deploymentTarget: string
  lastHealthCheckAt: string
}

const TENANTS: TenantOverviewRow[] = [
  {
    tenantId: 'oakwood-law',
    firmName: 'Oakwood Injury Law',
    firmSlug: 'oakwood-injury-law',
    primaryContactEmail: 'intake@oakwoodinjury.com',
    accountStatus: 'active',
    region: 'US · CA',
    practiceAreas: ['Personal injury', 'Motor vehicle accidents'],
    createdAt: '2025-01-12T10:15:00Z',
    onboardingStep: 6,
    onboardingTotalSteps: 6,
    onboardingElapsedMinutes: 170,
    planName: 'Pro',
    planSlug: 'pro',
    billingStatus: 'active',
    actualPriceMonthly: 597,
    currentMonthCalls: 842,
    currentMonthBookings: 96,
    provisioningStatus: 'active',
    deploymentTarget: 'fly.io · ord',
    lastHealthCheckAt: '2025-11-15T23:05:00Z',
  },
  {
    tenantId: 'harbor-legal',
    firmName: 'Harbor Legal Group',
    firmSlug: 'harbor-legal',
    primaryContactEmail: 'ops@harborlegal.co',
    accountStatus: 'trial',
    region: 'US · FL',
    practiceAreas: ['Personal injury'],
    createdAt: '2025-11-16T09:05:00Z',
    onboardingStep: 3,
    onboardingTotalSteps: 6,
    onboardingElapsedMinutes: 120,
    planName: 'Free Trial',
    planSlug: 'free-trial',
    billingStatus: 'trialing',
    actualPriceMonthly: 0,
    currentMonthCalls: 72,
    currentMonthBookings: 11,
    provisioningStatus: 'active',
    deploymentTarget: 'fly.io · iad',
    lastHealthCheckAt: '2025-11-16T10:40:00Z',
  },
  {
    tenantId: 'sunrise-law',
    firmName: 'Sunrise Workers Comp',
    firmSlug: 'sunrise-workers-comp',
    primaryContactEmail: 'admin@sunriselawfirm.com',
    accountStatus: 'at_risk',
    region: 'US · TX',
    practiceAreas: ['Workers’ compensation'],
    createdAt: '2024-09-03T14:20:00Z',
    onboardingStep: 6,
    onboardingTotalSteps: 6,
    onboardingElapsedMinutes: 60 * 24 * 40,
    planName: 'Basic',
    planSlug: 'basic',
    billingStatus: 'past_due',
    actualPriceMonthly: 297,
    currentMonthCalls: 312,
    currentMonthBookings: 27,
    provisioningStatus: 'active',
    deploymentTarget: 'gcp · us-central1',
    lastHealthCheckAt: '2025-11-15T18:00:00Z',
  },
  {
    tenantId: 'cliffside-law',
    firmName: 'Cliffside Trial Lawyers',
    firmSlug: 'cliffside-trial-lawyers',
    primaryContactEmail: 'partners@cliffsidelaw.com',
    accountStatus: 'suspended',
    region: 'US · NY',
    practiceAreas: ['Catastrophic injury'],
    createdAt: '2023-05-21T08:45:00Z',
    onboardingStep: 6,
    onboardingTotalSteps: 6,
    onboardingElapsedMinutes: 60 * 24 * 365,
    planName: 'Enterprise',
    planSlug: 'enterprise',
    billingStatus: 'canceled',
    actualPriceMonthly: 997,
    currentMonthCalls: 0,
    currentMonthBookings: 0,
    provisioningStatus: 'failed',
    deploymentTarget: 'fly.io · ewr',
    lastHealthCheckAt: '2025-08-01T12:00:00Z',
  },
]

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatMinutesToHoursMinutes(minutes: number): string {
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hrs === 0) return `${mins}m`
  if (mins === 0) return `${hrs}h`
  return `${hrs}h ${mins}m`
}

function getOnboardingProgress(tenant: TenantOverviewRow): number {
  if (!tenant.onboardingTotalSteps) return 0
  return Math.round((tenant.onboardingStep / tenant.onboardingTotalSteps) * 100)
}

function isOnboardingSlaBreached(tenant: TenantOverviewRow): boolean {
  // SLA: 6 hours (360 minutes)
  return tenant.onboardingElapsedMinutes > 360 && tenant.accountStatus === 'onboarding'
}

function getStatusPillClasses(status: TenantStatus): string {
  const base = 'inline-flex rounded-pill px-2.5 py-[3px] text-[11px] font-semibold'
  switch (status) {
    case 'active':
      return `${base} bg-tv-accent-secondary/10 text-tv-accent-secondary`
    case 'trial':
      return `${base} bg-tv-accent-primary/10 text-tv-accent-primary`
    case 'at_risk':
      return `${base} bg-tv-accent-warning/10 text-tv-accent-warning`
    case 'suspended':
    case 'cancelled':
      return `${base} bg-tv-accent-danger/10 text-tv-accent-danger`
    case 'onboarding':
    default:
      return `${base} bg-tv-border/40 text-tv-text-secondary`
  }
}

function getProvisioningBadgeClasses(status: ProvisioningStatus): string {
  const base =
    'inline-flex items-center rounded-pill border px-2.5 py-[3px] text-[11px] font-medium'
  if (status === 'active') {
    return `${base} border-emerald-500/40 bg-emerald-500/10 text-emerald-300`
  }
  if (status === 'pending') {
    return `${base} border-tv-accent-warning/40 bg-tv-accent-warning/10 text-tv-accent-warning`
  }
  return `${base} border-tv-accent-danger/40 bg-tv-accent-danger/10 text-tv-accent-danger`
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<TenantOverviewRow[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch tenants from API
  useEffect(() => {
    async function fetchTenants() {
      try {
        setLoading(true)
        const response = await fetch('/api/v1/tenants')
        if (!response.ok) throw new Error('Failed to fetch tenants')
        const data = await response.json()
        
        // Transform database format to frontend format
        const transformedTenants: TenantOverviewRow[] = (data.tenants || []).map((t: any) => ({
          tenantId: t.tenantId,
          firmName: t.firmName,
          firmSlug: t.firmSlug,
          primaryContactEmail: t.primaryContactEmail,
          accountStatus: t.accountStatus as TenantStatus,
          region: t.region,
          practiceAreas: Array.isArray(t.practiceAreas) ? t.practiceAreas : [],
          createdAt: t.createdAt,
          onboardingStep: t.onboardingStep,
          onboardingTotalSteps: t.onboardingTotalSteps,
          onboardingElapsedMinutes: t.onboardingElapsedMinutes,
          planName: t.planName,
          planSlug: t.planSlug,
          billingStatus: t.billingStatus as BillingStatus,
          actualPriceMonthly: t.actualPriceMonthly,
          currentMonthCalls: t.currentMonthCalls,
          currentMonthBookings: t.currentMonthBookings,
          provisioningStatus: t.provisioningStatus as ProvisioningStatus,
          deploymentTarget: t.deploymentTarget,
          lastHealthCheckAt: t.lastHealthCheckAt,
        }))
        
        setTenants(transformedTenants)
      } catch (error: any) {
        console.error('Error fetching tenants:', error)
        // Fallback to mock data if API fails
        setTenants(TENANTS)
      } finally {
        setLoading(false)
      }
    }

    fetchTenants()
  }, [])

  const totalTenants = tenants.length
  const activeTenants = tenants.filter((t) => t.accountStatus === 'active').length
  const trialTenants = tenants.filter((t) => t.accountStatus === 'trial').length
  const atRiskTenants = tenants.filter((t) => t.accountStatus === 'at_risk').length

  const totalMrr = tenants.filter((t) => t.billingStatus === 'active').reduce(
    (sum, t) => sum + t.actualPriceMonthly,
    0,
  )

  const totalCallsThisMonth = tenants.reduce(
    (sum, t) => sum + t.currentMonthCalls,
    0,
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Tenants overview</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor all law firms, their plans, onboarding progress, and provisioning health.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export CSV
          </button>
          <button
            onClick={() => {
              // TODO: Open create tenant modal
              window.location.href = '/tenants/new'
            }}
            className="inline-flex items-center rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Add tenant
          </button>
        </div>
      </div>

      {/* Filters and summary pills */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[2fr,3fr]">
        <div className="flex flex-wrap gap-3 rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-3">
          {[
            { label: 'Status', value: 'All statuses' },
            { label: 'Plan', value: 'All plans' },
            { label: 'Region', value: 'All regions' },
            { label: 'Sort', value: 'Newest first' },
          ].map((filter) => (
            <div key={filter.label} className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                {filter.label}
              </span>
              <button className="inline-flex items-center justify-between rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary">
                <span>{filter.value}</span>
                <span className="text-[9px]">▾</span>
              </button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-3 text-[11px]">
          <span className="rounded-pill bg-tv-bg-primary px-3 py-1 font-medium text-tv-text-secondary">
            Total tenants: <span className="text-tv-text-primary">{totalTenants}</span>
          </span>
          <span className="rounded-pill bg-tv-accent-secondary/10 px-3 py-1 font-medium text-tv-accent-secondary">
            Active: {activeTenants}
          </span>
          <span className="rounded-pill bg-tv-accent-primary/10 px-3 py-1 font-medium text-tv-accent-primary">
            Trials: {trialTenants}
          </span>
          <span className="rounded-pill bg-tv-accent-warning/10 px-3 py-1 font-medium text-tv-accent-warning">
            At risk: {atRiskTenants}
          </span>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-3 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-tv-text-secondary">
              Active tenants
            </span>
            <span className="text-[11px] text-tv-text-secondary">Total firms</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-tv-text-primary">{activeTenants}</span>
            <span className="text-xs text-tv-text-secondary">
              {totalTenants} total • {trialTenants} in trial
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-tv-bg-primary">
            <div
              className="h-1.5 rounded-full bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary"
              style={{
                width: totalTenants
                  ? `${Math.min(100, Math.round((activeTenants / totalTenants) * 100))}%`
                  : '0%',
              }}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-3 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-tv-text-secondary">
              Trials ending soon
            </span>
            <span className="text-[11px] text-tv-text-secondary">Next 14 days</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-tv-text-primary">{trialTenants}</span>
            <span className="text-xs text-tv-text-secondary">Watch for conversion</span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-tv-bg-primary">
            <div className="h-1.5 w-1/3 rounded-full bg-tv-accent-warning" />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-3 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-tv-text-secondary">
              At-risk / delinquent
            </span>
            <span className="text-[11px] text-tv-text-secondary">Billing & usage</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-tv-text-primary">{atRiskTenants}</span>
            <span className="text-xs text-tv-text-secondary">
              {formatCurrency(totalMrr)} MRR at risk
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-tv-bg-primary">
            <div className="h-1.5 w-1/2 rounded-full bg-tv-accent-danger" />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-3 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-tv-text-secondary">
              Calls this month
            </span>
            <span className="text-[11px] text-tv-text-secondary">Across all tenants</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-tv-text-primary">
              {totalCallsThisMonth.toLocaleString()}
            </span>
            <span className="text-xs text-tv-text-secondary">FSM traffic</span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-tv-bg-primary">
            <div className="h-1.5 w-2/3 rounded-full bg-gradient-to-r from-tv-accent-secondary to-tv-accent-primary" />
          </div>
        </div>
      </div>

      {/* Tenants table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft">
        <div className="flex flex-col gap-3 border-b border-tv-border px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-tv-text-primary">All tenants</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Overview of every law firm in the system, with plan, usage, onboarding, and
              provisioning status.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
              Add filter
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
              Saved views
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-xs md:text-sm">
            <thead>
              <tr className="bg-tv-bg-primary/40">
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Firm
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Plan / billing
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Usage (this month)
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Onboarding (6h SLA)
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Provisioning
                </th>
                <th className="px-6 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-6 py-8 text-center text-sm text-tv-text-secondary">
                    Loading tenants...
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-8 text-center text-sm text-tv-text-secondary">
                    No tenants found
                  </td>
                </tr>
              ) : (
                tenants.map((tenant, idx) => {
                const progress = getOnboardingProgress(tenant)
                const slaBreached = isOnboardingSlaBreached(tenant)

                return (
                  <tr
                    key={tenant.tenantId}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-tv-bg-primary/40' : 'bg-tv-bg-primary'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    {/* Firm */}
                    <td className="whitespace-nowrap px-6 py-3 align-top">
                      <div className="text-sm font-medium text-tv-text-primary">
                        {tenant.firmName}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-tv-text-secondary">
                        <span>{tenant.firmSlug}</span>
                        <span className="h-1 w-1 rounded-full bg-tv-border" />
                        <span>{tenant.region}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {tenant.practiceAreas.map((area) => (
                          <span
                            key={area}
                            className="rounded-pill bg-tv-bg-secondary px-2 py-[2px] text-[10px] text-tv-text-secondary"
                          >
                            {area}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="whitespace-nowrap px-6 py-3 align-top">
                      <span className={getStatusPillClasses(tenant.accountStatus)}>
                        {tenant.accountStatus === 'at_risk'
                          ? 'At risk'
                          : tenant.accountStatus.charAt(0).toUpperCase() +
                            tenant.accountStatus.slice(1).replace('_', ' ')}
                      </span>
                      <div className="mt-1 text-[11px] text-tv-text-secondary">
                        {tenant.accountStatus === 'trial'
                          ? 'On trial plan'
                          : tenant.accountStatus === 'onboarding'
                          ? 'Setup in progress'
                          : tenant.accountStatus === 'active'
                          ? 'Healthy'
                          : 'Needs attention'}
                      </div>
                    </td>

                    {/* Plan / billing */}
                    <td className="whitespace-nowrap px-6 py-3 align-top">
                      <div className="text-sm font-medium text-tv-text-primary">
                        {tenant.planName}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-tv-text-secondary">
                        <span>
                          {tenant.billingStatus === 'active'
                            ? 'Active subscription'
                            : tenant.billingStatus === 'trialing'
                            ? 'Trialing'
                            : tenant.billingStatus === 'past_due'
                            ? 'Past due'
                            : 'Canceled'}
                        </span>
                        {tenant.actualPriceMonthly > 0 && (
                          <span className="rounded-pill bg-tv-bg-primary px-2 py-[2px] text-[10px] text-tv-text-secondary">
                            {formatCurrency(tenant.actualPriceMonthly)}/mo
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Usage */}
                    <td className="whitespace-nowrap px-6 py-3 align-top">
                      <div className="text-sm font-medium text-tv-text-primary">
                        {tenant.currentMonthCalls.toLocaleString()} calls
                      </div>
                      <div className="mt-1 text-[11px] text-tv-text-secondary">
                        {tenant.currentMonthBookings} bookings
                      </div>
                    </td>

                    {/* Onboarding / SLA */}
                    <td className="px-6 py-3 align-top">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-tv-text-secondary">
                        <span>
                          {tenant.onboardingStep}/{tenant.onboardingTotalSteps} steps
                        </span>
                        <span
                          className={slaBreached ? 'text-tv-accent-warning' : 'text-tv-text-secondary'}
                        >
                          {formatMinutesToHoursMinutes(tenant.onboardingElapsedMinutes)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-tv-bg-primary">
                        <div
                          className={`h-1.5 rounded-full ${
                            slaBreached
                              ? 'bg-tv-accent-warning'
                              : 'bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary'
                          }`}
                          style={{ width: `${Math.min(100, progress)}%` }}
                        />
                      </div>
                      {slaBreached && (
                        <div className="mt-1 text-[10px] font-medium text-tv-accent-warning">
                          SLA 6h breached — escalate.
                        </div>
                      )}
                    </td>

                    {/* Provisioning */}
                    <td className="whitespace-nowrap px-6 py-3 align-top">
                      <div className="flex flex-col gap-1">
                        <span className={getProvisioningBadgeClasses(tenant.provisioningStatus)}>
                          {tenant.provisioningStatus === 'active'
                            ? 'Deployed'
                            : tenant.provisioningStatus === 'pending'
                            ? 'Provisioning'
                            : 'Deployment failed'}
                        </span>
                        <span className="text-[11px] text-tv-text-secondary">
                          {tenant.deploymentTarget}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="whitespace-nowrap px-6 py-3 align-top text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/tenants/${tenant.tenantId}`}
                          className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                        >
                          View
                        </Link>
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-2.5 py-1.5 text-[11px] text-tv-text-secondary hover:bg-tv-bg-secondary">
                          ⋯
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
