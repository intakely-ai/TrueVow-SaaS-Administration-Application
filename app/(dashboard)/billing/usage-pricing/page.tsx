'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface PricingRule {
  rule_id: string
  plan_id: string
  metric_type: string
  pricing_model: string
  base_price_per_unit: number
  included_units: number
  tier_1_max?: number
  tier_1_price?: number
  tier_2_max?: number
  tier_2_price?: number
  tier_3_price?: number
  is_active: boolean
  pricing_tiers?: {
    tier_name: string
    tier_code: string
  }
}

export default function UsagePricingPage() {
  const [rules, setRules] = useState<PricingRule[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    fetchRules()
  }, [])

  async function fetchRules() {
    try {
      const response = await fetch('/api/v1/billing/usage-pricing-rules')
      const data = await response.json()
      setRules(data.rules || [])
    } catch (error) {
      console.error('Error fetching pricing rules:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-tv-accent-primary border-r-transparent"></div>
          <p className="mt-4 text-tv-text-secondary">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Usage-Based Pricing Rules
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Configure pricing for usage-based billing metrics (calls, API requests, storage, etc.)
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]"
        >
          + Create Pricing Rule
        </button>
      </div>

      {/* Rules Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Plan
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Metric Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Pricing Model
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Base Price/Unit
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Included Units
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {rules.length > 0 ? (
                rules.map((rule, idx) => (
                  <tr
                    key={rule.rule_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {rule.pricing_tiers?.tier_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {rule.metric_type.replace('_', ' ')}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {rule.pricing_model}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      ${rule.base_price_per_unit.toFixed(4)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {rule.included_units.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span
                        className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                          rule.is_active
                            ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                            : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                        }`}
                      >
                        {rule.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <Link
                        href={`/billing/usage-pricing/${rule.rule_id}`}
                        className="text-tv-accent-primary hover:underline text-xs"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                  >
                    No pricing rules found. Create your first rule to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

