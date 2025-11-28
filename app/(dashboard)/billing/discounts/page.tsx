'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Discount {
  id: string
  code: string
  type: 'percentage' | 'fixed_amount' | 'free_trial'
  value: number
  status: 'active' | 'inactive' | 'expired'
  validFrom: string
  validUntil?: string
  usageLimit?: number
  usedCount: number
  applicablePlans: string[]
  minPurchaseAmount?: number
}

const MOCK_DISCOUNTS: Discount[] = [
  {
    id: 'discount-1',
    code: 'FOUNDER2025',
    type: 'percentage',
    value: 35,
    status: 'active',
    validFrom: '2025-01-01',
    validUntil: '2025-12-31',
    usageLimit: 100,
    usedCount: 24,
    applicablePlans: ['solo_standard', 'solo_founding'],
  },
  {
    id: 'discount-2',
    code: 'FIRST11FREE',
    type: 'free_trial',
    value: 11,
    status: 'active',
    validFrom: '2025-01-01',
    usageLimit: 50,
    usedCount: 12,
    applicablePlans: ['solo_standard'],
  },
]

export default function DiscountsPage() {
  const [showAddModal, setShowAddModal] = useState(false)

  const activeDiscounts = MOCK_DISCOUNTS.filter((d) => d.status === 'active').length
  const totalUsage = MOCK_DISCOUNTS.reduce((sum, d) => sum + d.usedCount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/billing" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Billing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Discounts</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Discount Codes</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage promotional discount codes, free trial credits, and special pricing offers.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Create Discount
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active Discounts</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeDiscounts}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Usage</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalUsage}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Discounts</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_DISCOUNTS.length}</p>
        </div>
      </div>

      {/* Discounts Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Discount Codes</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Code</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Type</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Value</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Valid Period</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Usage</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Applicable Plans</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_DISCOUNTS.map((discount, idx) => {
                const statusColor =
                  discount.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : discount.status === 'expired'
                    ? 'bg-tv-bg-primary text-tv-text-secondary'
                    : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                const typeLabel =
                  discount.type === 'percentage'
                    ? 'Percentage'
                    : discount.type === 'fixed_amount'
                    ? 'Fixed Amount'
                    : 'Free Trial'
                const valueDisplay =
                  discount.type === 'percentage'
                    ? `${discount.value}%`
                    : discount.type === 'fixed_amount'
                    ? `$${discount.value}`
                    : `${discount.value} free bookings`
                return (
                  <tr
                    key={discount.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3">
                      <code className="rounded bg-tv-bg-secondary px-2 py-1 text-sm font-semibold text-tv-text-primary">
                        {discount.code}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{typeLabel}</td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">{valueDisplay}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {discount.status.charAt(0).toUpperCase() + discount.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(discount.validFrom).toLocaleDateString()}
                      {discount.validUntil && ` - ${new Date(discount.validUntil).toLocaleDateString()}`}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {discount.usedCount}
                      {discount.usageLimit && ` / ${discount.usageLimit}`}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {discount.applicablePlans.join(', ')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        Edit
                      </button>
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

