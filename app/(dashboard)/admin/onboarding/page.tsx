'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils/formatters'
import Link from 'next/link'

interface OnboardingTenant {
  tenant_id: string
  firm_name: string
  firm_slug: string
  account_status: string
  onboarding_completed: boolean
  onboarding_step?: string
  onboarding_started_at?: string
  onboarding_completed_at?: string
  created_at: string
  primary_contact_email?: string
  progress_percentage: number
  sla_status: 'on_track' | 'at_risk' | 'overdue'
  days_since_start: number
  estimated_completion?: string
}

const ONBOARDING_STEPS = [
  { key: 'account_created', label: 'Account Created', order: 1 },
  { key: 'payment_added', label: 'Payment Method Added', order: 2 },
  { key: 'first_call', label: 'First Call Completed', order: 3 },
  { key: 'settings_configured', label: 'Settings Configured', order: 4 },
  { key: 'first_booking', label: 'First Booking Created', order: 5 },
  { key: 'onboarding_complete', label: 'Onboarding Complete', order: 6 },
]

const SLA_TARGET_DAYS = 7 // Target: 7 days to complete onboarding

export default function OnboardingPage() {
  const [tenants, setTenants] = useState<OnboardingTenant[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')

  useEffect(() => {
    fetchOnboardingTenants()
  }, [filterStatus])

  async function fetchOnboardingTenants() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filterStatus) params.set('status', filterStatus)

      const response = await fetch(`/api/v1/admin/onboarding?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch onboarding tenants')
      const data = await response.json()
      setTenants(data.tenants || [])
    } catch (error: any) {
      console.error('Error fetching onboarding tenants:', error)
    } finally {
      setLoading(false)
    }
  }

  function getStepOrder(step?: string): number {
    if (!step) return 0
    const found = ONBOARDING_STEPS.find((s) => s.key === step)
    return found?.order || 0
  }

  function calculateProgress(tenant: OnboardingTenant): number {
    if (tenant.onboarding_completed) return 100
    const currentStepOrder = getStepOrder(tenant.onboarding_step)
    return Math.round((currentStepOrder / ONBOARDING_STEPS.length) * 100)
  }

  function getSLAStatus(tenant: OnboardingTenant): 'on_track' | 'at_risk' | 'overdue' {
    if (tenant.onboarding_completed) return 'on_track'
    const daysRemaining = SLA_TARGET_DAYS - tenant.days_since_start
    if (daysRemaining < 0) return 'overdue'
    if (daysRemaining <= 2) return 'at_risk'
    return 'on_track'
  }

  const stats = {
    total: tenants.length,
    completed: tenants.filter((t) => t.onboarding_completed).length,
    in_progress: tenants.filter((t) => !t.onboarding_completed).length,
    on_track: tenants.filter((t) => getSLAStatus(t) === 'on_track').length,
    at_risk: tenants.filter((t) => getSLAStatus(t) === 'at_risk').length,
    overdue: tenants.filter((t) => getSLAStatus(t) === 'overdue').length,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Onboarding Progress Tracking</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Monitor tenant onboarding progress and SLA compliance.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs font-medium text-tv-text-secondary mb-1">Total Onboarding</p>
          <p className="text-2xl font-semibold text-tv-text-primary">{stats.total}</p>
          <p className="text-xs text-tv-text-secondary mt-1">
            {stats.completed} completed, {stats.in_progress} in progress
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs font-medium text-tv-text-secondary mb-1">On Track</p>
          <p className="text-2xl font-semibold text-emerald-300">{stats.on_track}</p>
          <p className="text-xs text-tv-text-secondary mt-1">Meeting SLA target</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs font-medium text-tv-text-secondary mb-1">At Risk / Overdue</p>
          <p className="text-2xl font-semibold text-tv-accent-warning">
            {stats.at_risk + stats.overdue}
          </p>
          <p className="text-xs text-tv-text-secondary mt-1">
            {stats.at_risk} at risk, {stats.overdue} overdue
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilterStatus('')}
          className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
            filterStatus === ''
              ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilterStatus('in_progress')}
          className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
            filterStatus === 'in_progress'
              ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          In Progress
        </button>
        <button
          onClick={() => setFilterStatus('at_risk')}
          className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
            filterStatus === 'at_risk'
              ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          At Risk
        </button>
        <button
          onClick={() => setFilterStatus('overdue')}
          className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
            filterStatus === 'overdue'
              ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Overdue
        </button>
      </div>

      {/* Onboarding List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <p className="text-sm text-tv-text-secondary">Loading onboarding data...</p>
          </div>
        ) : tenants.length === 0 ? (
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-8 text-center">
            <p className="text-sm text-tv-text-secondary">No onboarding tenants found</p>
          </div>
        ) : (
          tenants.map((tenant) => {
            const progress = calculateProgress(tenant)
            const slaStatus = getSLAStatus(tenant)
            const currentStep = ONBOARDING_STEPS.find((s) => s.key === tenant.onboarding_step)

            return (
              <div
                key={tenant.tenant_id}
                className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <Link
                        href={`/tenants/${tenant.tenant_id}`}
                        className="font-semibold text-tv-text-primary hover:text-tv-accent-primary"
                      >
                        {tenant.firm_name}
                      </Link>
                      <span
                        className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold ${
                          slaStatus === 'on_track'
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : slaStatus === 'at_risk'
                            ? 'bg-yellow-500/10 text-yellow-300'
                            : 'bg-red-500/10 text-red-300'
                        }`}
                      >
                        {slaStatus === 'on_track'
                          ? 'ON TRACK'
                          : slaStatus === 'at_risk'
                          ? 'AT RISK'
                          : 'OVERDUE'}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-tv-text-primary">
                          {progress}% Complete
                        </span>
                        <span className="text-xs text-tv-text-secondary">
                          Day {tenant.days_since_start} of {SLA_TARGET_DAYS}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-tv-bg-primary overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            slaStatus === 'on_track'
                              ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                              : slaStatus === 'at_risk'
                              ? 'bg-gradient-to-r from-yellow-500 to-yellow-400'
                              : 'bg-gradient-to-r from-red-500 to-red-400'
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Current Step */}
                    <div className="flex items-center gap-2 text-xs text-tv-text-secondary">
                      <span>Current Step:</span>
                      <span className="font-medium text-tv-text-primary">
                        {currentStep?.label || tenant.onboarding_step || 'Not started'}
                      </span>
                    </div>

                    {/* Steps List */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {ONBOARDING_STEPS.map((step, index) => {
                        const stepOrder = getStepOrder(tenant.onboarding_step)
                        const isCompleted = step.order <= stepOrder
                        const isCurrent = step.key === tenant.onboarding_step

                        return (
                          <div
                            key={step.key}
                            className={`flex items-center gap-1 rounded-pill px-2 py-1 text-[10px] font-medium ${
                              isCompleted
                                ? 'bg-emerald-500/10 text-emerald-300'
                                : isCurrent
                                ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                                : 'bg-tv-bg-primary text-tv-text-secondary'
                            }`}
                          >
                            {isCompleted ? '✓' : isCurrent ? '→' : '○'} {step.label}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="ml-4 text-right text-xs text-tv-text-secondary">
                    <p>Started: {formatDate(tenant.onboarding_started_at || tenant.created_at)}</p>
                    {tenant.onboarding_completed_at && (
                      <p>Completed: {formatDate(tenant.onboarding_completed_at)}</p>
                    )}
                    {tenant.estimated_completion && (
                      <p className="text-tv-accent-warning">
                        Est. completion: {formatDate(tenant.estimated_completion)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

