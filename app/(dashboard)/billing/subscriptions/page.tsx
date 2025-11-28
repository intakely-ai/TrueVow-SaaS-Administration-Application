'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Subscription {
  id: string
  tenantId: string
  firmName: string
  planType: string
  planName: string
  status: 'active' | 'cancelled' | 'suspended' | 'trial' | 'past_due'
  currentPeriodStart: string
  currentPeriodEnd: string
  pricePerUnit: number
  monthlyPrice: number
  nextBillingDate: string
  autoRenew: boolean
  stripeSubscriptionId?: string
  stripeCustomerId?: string
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [selectedPlan, setSelectedPlan] = useState<string>('all')

  useEffect(() => {
    fetchSubscriptions()
  }, [selectedStatus, selectedPlan])

  async function fetchSubscriptions() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (selectedStatus !== 'all') params.append('status', selectedStatus)
      if (selectedPlan !== 'all') params.append('plan_type', selectedPlan)

      const response = await fetch(`/api/v1/billing/subscriptions?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch subscriptions')
      const data = await response.json()
      setSubscriptions(data.subscriptions || [])
    } catch (error: any) {
      console.error('Error fetching subscriptions:', error)
      setSubscriptions([])
    } finally {
      setLoading(false)
    }
  }

  const filteredSubscriptions = subscriptions.filter((s) => {
    const statusMatch = selectedStatus === 'all' || s.status === selectedStatus
    const planMatch = selectedPlan === 'all' || s.planType === selectedPlan
    return statusMatch && planMatch
  })

  const activeSubscriptions = subscriptions.filter((s) => s.status === 'active').length
  const totalMRR = subscriptions.filter((s) => s.status === 'active').reduce((sum, s) => sum + (s.monthlyPrice || 0), 0)
  const totalUsage = subscriptions.length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/billing" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Billing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Subscriptions</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Subscriptions</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage tenant subscriptions, plan changes, upgrades, and downgrades.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active Subscriptions</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeSubscriptions}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total MRR</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">${totalMRR.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Usage</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalUsage}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Subscriptions</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{subscriptions.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="flex gap-2">
          <span className="text-xs font-medium text-tv-text-secondary">Status:</span>
          {['all', 'active', 'cancelled', 'suspended', 'trial'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedStatus === status
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <span className="text-xs font-medium text-tv-text-secondary">Plan:</span>
          {['all', 'free_webchat', 'solo_standard', 'solo_founding'].map((plan) => (
            <button
              key={plan}
              onClick={() => setSelectedPlan(plan)}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedPlan === plan
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {plan === 'all'
                ? 'All'
                : plan === 'free_webchat'
                ? 'Free Webchat'
                : plan === 'solo_standard'
                ? 'Solo Standard'
                : 'Solo Founding'}
            </button>
          ))}
        </div>
      </div>

      {/* Subscriptions Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Subscriptions</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Plan Type</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Price/Unit</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Monthly Usage</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Monthly Bill</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Next Billing</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Auto Renew</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-6 text-center text-sm text-tv-text-secondary">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : filteredSubscriptions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-6 text-center text-sm text-tv-text-secondary">
                    No subscriptions found
                  </td>
                </tr>
              ) : (
                filteredSubscriptions.map((sub, idx) => {
                const statusColor =
                  sub.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : sub.status === 'cancelled'
                    ? 'bg-tv-bg-primary text-tv-text-secondary'
                    : sub.status === 'suspended'
                    ? 'bg-red-500/10 text-red-300'
                    : 'bg-blue-500/10 text-blue-300'
                const planLabel =
                  sub.planType === 'free_webchat'
                    ? 'Free Webchat'
                    : sub.planType === 'solo_standard'
                    ? 'Solo Standard'
                    : 'Solo Founding'
                return (
                  <tr
                    key={sub.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{sub.firmName}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{sub.planName}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {sub.status.charAt(0).toUpperCase() + sub.status.slice(1).replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${sub.pricePerUnit || 0}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">—</td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${(sub.monthlyPrice || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {sub.nextBillingDate ? new Date(sub.nextBillingDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {sub.autoRenew ? (
                        <span className="inline-flex rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] font-semibold text-emerald-300">
                          Yes
                        </span>
                      ) : (
                        <span className="text-tv-text-secondary/50">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          View
                        </button>
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          Modify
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

