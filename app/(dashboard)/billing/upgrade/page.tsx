'use client'

import { useState } from 'react'
import Link from 'next/link'

interface UpgradeOption {
  id: string
  fromPlan: string
  toPlan: string
  priceDifference: number
  features: string[]
  estimatedSavings?: number
}

const UPGRADE_OPTIONS: UpgradeOption[] = [
  {
    id: 'upgrade-1',
    fromPlan: 'free_webchat',
    toPlan: 'solo_standard',
    priceDifference: 29,
    features: [
      'Phone intake calls',
      'Qualified booking tracking',
      'Usage-based billing',
      'Priority support',
    ],
  },
  {
    id: 'upgrade-2',
    fromPlan: 'solo_standard',
    toPlan: 'solo_founding',
    priceDifference: -10,
    features: [
      'Discounted rate ($19 vs $29)',
      '3 free bookings per month',
      'Founding member benefits',
      'Priority feature access',
    ],
    estimatedSavings: 120,
  },
]

export default function UpgradePage() {
  const [selectedTenant, setSelectedTenant] = useState<string>('')

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/billing" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Billing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Upgrade</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Plan Upgrades</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage tenant plan upgrades, downgrades, and plan changes with prorated billing.
          </p>
        </div>
      </div>

      {/* Tenant Selection */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">Select Tenant</h2>
        <div className="flex gap-2">
          <select
            value={selectedTenant}
            onChange={(e) => setSelectedTenant(e.target.value)}
            className="flex-1 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
          >
            <option value="">Select a tenant...</option>
            <option value="tenant-1">Metro Legal Services</option>
            <option value="tenant-2">Coastal Law Firm</option>
            <option value="tenant-3">Summit Injury Law</option>
          </select>
        </div>
      </div>

      {/* Upgrade Options */}
      {selectedTenant && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-tv-text-primary">Available Upgrades</h2>
          {UPGRADE_OPTIONS.map((option) => {
            const fromLabel =
              option.fromPlan === 'free_webchat'
                ? 'Free Webchat'
                : option.fromPlan === 'solo_standard'
                ? 'Solo Standard'
                : 'Solo Founding'
            const toLabel =
              option.toPlan === 'free_webchat'
                ? 'Free Webchat'
                : option.toPlan === 'solo_standard'
                ? 'Solo Standard'
                : 'Solo Founding'
            return (
              <div
                key={option.id}
                className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-tv-text-primary">
                        {fromLabel} → {toLabel}
                      </h3>
                      {option.priceDifference < 0 && (
                        <span className="inline-flex rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] font-semibold text-emerald-300">
                          Save ${Math.abs(option.priceDifference)}/booking
                        </span>
                      )}
                    </div>
                    {option.estimatedSavings && (
                      <p className="mt-1 text-xs text-tv-text-secondary">
                        Estimated annual savings: ${option.estimatedSavings}
                      </p>
                    )}
                    <div className="mt-4">
                      <p className="mb-2 text-xs font-semibold text-tv-text-secondary">New Features:</p>
                      <ul className="list-inside list-disc space-y-1 text-xs text-tv-text-secondary">
                        {option.features.map((feature, idx) => (
                          <li key={idx}>{feature}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="ml-4">
                    <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
                      Upgrade Now
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Upgrade History */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">Recent Upgrades</h2>
        <div className="text-center text-xs text-tv-text-secondary">
          No recent upgrades. Upgrade history will appear here.
        </div>
      </div>
    </div>
  )
}

