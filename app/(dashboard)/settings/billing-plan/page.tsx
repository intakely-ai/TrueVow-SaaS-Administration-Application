'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils/formatters'

interface Subscription {
  subscription_id: string
  plan_id: string
  status: string
  effective_price_monthly: number
  billing_cycle_start: string
  billing_cycle_end: string
  next_billing_date: string
  plan: {
    plan_id: string
    plan_name: string
    plan_slug: string
    tier_name: string
    base_price_monthly: number
    max_monthly_calls?: number
    max_users?: number
    max_storage_gb?: number
  }
}

interface UsageMetrics {
  calls_handled: number
  bookings_created: number
  leads_qualified: number
  storage_used_gb: number
  api_requests: number
}

interface Plan {
  plan_id: string
  plan_name: string
  plan_slug: string
  tier_name: string
  tier_level: number
  base_price_monthly: number
  plan_description?: string
  max_monthly_calls?: number
  max_users?: number
  max_storage_gb?: number
  module_intake_enabled: boolean
  module_draft_enabled: boolean
  module_settle_enabled: boolean
  module_connect_enabled: boolean
}

export default function BillingPlanSettingsPage() {
  const searchParams = useSearchParams()
  const tenantId = searchParams.get('tenant_id')
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [usage, setUsage] = useState<UsageMetrics | null>(null)
  const [availablePlans, setAvailablePlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [upgrading, setUpgrading] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)

  useEffect(() => {
    if (tenantId) {
      fetchData()
    } else {
      setLoading(false)
    }
  }, [tenantId])

  async function fetchData() {
    if (!tenantId) return

    try {
      setLoading(true)
      
      // Fetch subscription
      const subResponse = await fetch(`/api/v1/tenants/${tenantId}/subscription`)
      if (subResponse.ok) {
        const subData = await subResponse.json()
        setSubscription(subData.subscription)
      }

      // Fetch usage metrics
      const usageResponse = await fetch(`/api/v1/tenants/${tenantId}/usage`)
      if (usageResponse.ok) {
        const usageData = await usageResponse.json()
        setUsage(usageData.usage)
      }

      // Fetch available plans
      const plansResponse = await fetch('/api/v1/plans')
      if (plansResponse.ok) {
        const plansData = await plansResponse.json()
        setAvailablePlans(plansData.plans || [])
      }
    } catch (error: any) {
      console.error('Error fetching billing data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleUpgradeDowngrade(newPlanId: string) {
    if (!tenantId || !subscription) return

    try {
      setUpgrading(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/subscription/change-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          new_plan_id: newPlanId,
          effective_immediately: false,  // Change at end of billing cycle
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to change plan')
      }

      alert('Plan change scheduled successfully! The change will take effect at the end of your current billing cycle.')
      fetchData()
      setSelectedPlan(null)
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setUpgrading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading billing information...</p>
      </div>
    )
  }

  if (!tenantId) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Please select a tenant to view billing & plan settings</p>
        <Link href="/tenants" className="mt-4 text-sm text-tv-accent-primary hover:underline">
          Go to Tenants →
        </Link>
      </div>
    )
  }

  if (!subscription) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">No subscription found for this tenant</p>
      </div>
    )
  }

  const currentPlan = subscription.plan
  const currentTierLevel = availablePlans.find(p => p.plan_id === currentPlan.plan_id)?.tier_level || 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Billing & Plan Settings</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Manage subscription plan, view usage meters, and upgrade or downgrade.
        </p>
      </div>

      {/* Current Subscription */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Current Subscription</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-tv-text-secondary mb-1">Plan</p>
            <p className="text-lg font-semibold text-tv-text-primary">{currentPlan.plan_name}</p>
            <p className="text-xs text-tv-text-secondary mt-1 capitalize">{currentPlan.tier_name.replace('_', ' ')}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-tv-text-secondary mb-1">Monthly Price</p>
            <p className="text-lg font-semibold text-tv-text-primary">
              {formatCurrency(subscription.effective_price_monthly)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-tv-text-secondary mb-1">Status</p>
            <span className={`inline-flex rounded-pill px-2 py-1 text-xs font-semibold ${
              subscription.status === 'active' ? 'bg-emerald-500/10 text-emerald-300' :
              subscription.status === 'past_due' ? 'bg-tv-accent-warning/10 text-tv-accent-warning' :
              'bg-tv-accent-danger/10 text-tv-accent-danger'
            }`}>
              {subscription.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-tv-text-secondary mb-1">Next Billing Date</p>
            <p className="text-sm font-medium text-tv-text-primary">
              {new Date(subscription.next_billing_date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Usage Meters */}
      {usage && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Usage Meters (Current Month)</h2>
          <div className="space-y-4">
            {currentPlan.max_monthly_calls !== null && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-tv-text-primary">Calls Handled</span>
                  <span className="text-sm text-tv-text-secondary">
                    {usage.calls_handled} / {currentPlan.max_monthly_calls || '∞'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-tv-bg-primary overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary transition-all"
                    style={{
                      width: `${Math.min((usage.calls_handled / (currentPlan.max_monthly_calls || 1)) * 100, 100)}%`,
                    }}
                  />
                </div>
                {usage.calls_handled >= (currentPlan.max_monthly_calls || 0) * 0.9 && (
                  <p className="text-xs text-tv-accent-warning mt-1">⚠️ Approaching limit</p>
                )}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-tv-text-primary">Bookings Created</span>
                <span className="text-sm text-tv-text-secondary">{usage.bookings_created}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-tv-text-primary">Leads Qualified</span>
                <span className="text-sm text-tv-text-secondary">{usage.leads_qualified}</span>
              </div>
            </div>

            {currentPlan.max_storage_gb !== null && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-tv-text-primary">Storage Used</span>
                  <span className="text-sm text-tv-text-secondary">
                    {usage.storage_used_gb.toFixed(2)} GB / {currentPlan.max_storage_gb || '∞'} GB
                  </span>
                </div>
                <div className="h-2 rounded-full bg-tv-bg-primary overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary transition-all"
                    style={{
                      width: `${Math.min((usage.storage_used_gb / (currentPlan.max_storage_gb || 1)) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {currentPlan.max_users !== null && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-tv-text-primary">Active Users</span>
                  <span className="text-sm text-tv-text-secondary">
                    {/* TODO: Fetch actual user count */}
                    N/A / {currentPlan.max_users || '∞'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Available Plans */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Available Plans</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {availablePlans
            .filter(plan => plan.plan_slug !== 'free_trial' && plan.tier_name !== 'custom')
            .sort((a, b) => a.tier_level - b.tier_level)
            .map((plan) => {
              const isCurrentPlan = plan.plan_id === currentPlan.plan_id
              const isUpgrade = plan.tier_level > currentTierLevel
              const isDowngrade = plan.tier_level < currentTierLevel

              return (
                <div
                  key={plan.plan_id}
                  className={`rounded-lg border p-4 ${
                    isCurrentPlan
                      ? 'border-tv-accent-primary bg-tv-accent-primary/5'
                      : 'border-tv-border bg-tv-bg-primary'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-tv-text-primary">{plan.plan_name}</h3>
                    {isCurrentPlan && (
                      <span className="text-xs font-medium text-tv-accent-primary">Current</span>
                    )}
                  </div>
                  <p className="text-lg font-semibold text-tv-text-primary mb-2">
                    {formatCurrency(plan.base_price_monthly)}/mo
                  </p>
                  {plan.plan_description && (
                    <p className="text-xs text-tv-text-secondary mb-3">{plan.plan_description}</p>
                  )}
                  <div className="space-y-1 mb-4 text-xs text-tv-text-secondary">
                    {plan.max_monthly_calls && (
                      <p>• {plan.max_monthly_calls.toLocaleString()} calls/month</p>
                    )}
                    {plan.max_users && <p>• {plan.max_users} users</p>}
                    {plan.max_storage_gb && <p>• {plan.max_storage_gb} GB storage</p>}
                    <p>• {plan.module_intake_enabled ? '✓' : '✗'} Intake Module</p>
                    <p>• {plan.module_draft_enabled ? '✓' : '✗'} Draft Module</p>
                    <p>• {plan.module_settle_enabled ? '✓' : '✗'} Settle Module</p>
                    <p>• {plan.module_connect_enabled ? '✓' : '✗'} Connect Module</p>
                  </div>
                  {!isCurrentPlan && (
                    <button
                      onClick={() => {
                        setSelectedPlan(plan.plan_id)
                        handleUpgradeDowngrade(plan.plan_id)
                      }}
                      disabled={upgrading}
                      className={`w-full rounded-pill px-3 py-2 text-xs font-medium transition-colors ${
                        isUpgrade
                          ? 'bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary text-tv-text-primary shadow-md'
                          : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
                      } disabled:opacity-50`}
                    >
                      {upgrading && selectedPlan === plan.plan_id
                        ? 'Processing...'
                        : isUpgrade
                        ? 'Upgrade'
                        : 'Downgrade'}
                    </button>
                  )}
                </div>
              )
            })}
        </div>
      </div>

      {/* Billing History Link */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-tv-text-primary">Billing History</p>
            <p className="text-xs text-tv-text-secondary mt-1">View invoices and payment history</p>
          </div>
          <Link
            href={`/billing?tenant_id=${tenantId}`}
            className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
          >
            View History →
          </Link>
        </div>
      </div>
    </div>
  )
}

