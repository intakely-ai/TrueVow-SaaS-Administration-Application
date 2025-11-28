'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Affiliate {
  id: string
  name: string
  email: string
  referralCode: string
  commissionRate: number
  status: 'active' | 'inactive' | 'suspended'
  totalReferrals: number
  convertedReferrals: number
  totalEarnings: number
  pendingPayout: number
  paidOut: number
  createdAt: string
  lastActivity?: string
}

const MOCK_AFFILIATES: Affiliate[] = [
  {
    id: 'affiliate-1',
    name: 'Legal Marketing Pro',
    email: 'contact@legalmarketingpro.com',
    referralCode: 'LEGALPRO2025',
    commissionRate: 15,
    status: 'active',
    totalReferrals: 24,
    convertedReferrals: 8,
    totalEarnings: 3480,
    pendingPayout: 870,
    paidOut: 2610,
    createdAt: '2024-03-15',
    lastActivity: '2025-01-18',
  },
  {
    id: 'affiliate-2',
    name: 'Attorney Network',
    email: 'info@attorneynetwork.com',
    referralCode: 'ATTORNEYNET',
    commissionRate: 20,
    status: 'active',
    totalReferrals: 18,
    convertedReferrals: 5,
    totalEarnings: 1450,
    pendingPayout: 580,
    paidOut: 870,
    createdAt: '2024-05-20',
    lastActivity: '2025-01-15',
  },
]

export default function AffiliatesPage() {
  const [selectedStatus, setSelectedStatus] = useState<string>('all')

  const filteredAffiliates =
    selectedStatus === 'all'
      ? MOCK_AFFILIATES
      : MOCK_AFFILIATES.filter((a) => a.status === selectedStatus)

  const activeAffiliates = MOCK_AFFILIATES.filter((a) => a.status === 'active').length
  const totalReferrals = MOCK_AFFILIATES.reduce((sum, a) => sum + a.totalReferrals, 0)
  const totalPendingPayouts = MOCK_AFFILIATES.reduce((sum, a) => sum + a.pendingPayout, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/leads" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Leads
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Affiliates</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Affiliate Program</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage affiliate partners, track referrals, and process commission payouts.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + Add Affiliate
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Affiliates</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_AFFILIATES.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active Affiliates</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeAffiliates}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Referrals</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalReferrals}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Pending Payouts</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            ${totalPendingPayouts.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {['all', 'active', 'inactive', 'suspended'].map((status) => (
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

      {/* Affiliates Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Affiliates</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Affiliate</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Referral Code</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Commission Rate</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Referrals</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Converted</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Total Earnings</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Pending</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Paid Out</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAffiliates.map((affiliate, idx) => {
                const statusColor =
                  affiliate.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : affiliate.status === 'suspended'
                    ? 'bg-red-500/10 text-red-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const conversionRate =
                  affiliate.totalReferrals > 0
                    ? ((affiliate.convertedReferrals / affiliate.totalReferrals) * 100).toFixed(1)
                    : '0.0'
                return (
                  <tr
                    key={affiliate.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-tv-text-primary">{affiliate.name}</p>
                        <p className="text-[11px] text-tv-text-secondary/70">{affiliate.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-tv-bg-primary px-2 py-1 text-[10px] font-semibold text-tv-text-primary">
                        {affiliate.referralCode}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {affiliate.commissionRate}%
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {affiliate.status.charAt(0).toUpperCase() + affiliate.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {affiliate.totalReferrals}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div>
                        <span className="font-medium text-tv-text-primary">{affiliate.convertedReferrals}</span>
                        <span className="ml-1 text-[11px] text-tv-text-secondary">({conversionRate}%)</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${affiliate.totalEarnings.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-accent-warning">
                      ${affiliate.pendingPayout.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      ${affiliate.paidOut.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          View
                        </button>
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          Payout
                        </button>
                      </div>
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
