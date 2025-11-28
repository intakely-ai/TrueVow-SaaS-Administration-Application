'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Partner {
  id: string
  name: string
  type: 'referral_network' | 'strategic_partner' | 'reseller' | 'other'
  contactEmail: string
  contactName: string
  phone?: string
  status: 'active' | 'inactive' | 'pending'
  referralCount: number
  convertedLeads: number
  totalRevenue: number
  commissionRate: number
  createdAt: string
}

const MOCK_PARTNERS: Partner[] = [
  {
    id: 'partner-1',
    name: 'Legal Referral Network',
    type: 'referral_network',
    contactEmail: 'contact@legalreferral.com',
    contactName: 'John Smith',
    phone: '(555) 123-4567',
    status: 'active',
    referralCount: 24,
    convertedLeads: 12,
    totalRevenue: 45000,
    commissionRate: 15,
    createdAt: '2024-06-15',
  },
  {
    id: 'partner-2',
    name: 'LegalTech Solutions Inc',
    type: 'strategic_partner',
    contactEmail: 'partners@legaltechsolutions.com',
    contactName: 'Sarah Johnson',
    status: 'active',
    referralCount: 18,
    convertedLeads: 8,
    totalRevenue: 32000,
    commissionRate: 20,
    createdAt: '2024-08-20',
  },
]

export default function PartnersPage() {
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null)

  const totalPartners = MOCK_PARTNERS.length
  const activePartners = MOCK_PARTNERS.filter((p) => p.status === 'active').length
  const totalReferrals = MOCK_PARTNERS.reduce((sum, p) => sum + p.referralCount, 0)
  const totalConverted = MOCK_PARTNERS.reduce((sum, p) => sum + p.convertedLeads, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/leads" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Leads
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Partners</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Partner Management</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage partner law firms, referral networks, and strategic partnerships.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + Add Partner
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Partners</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalPartners}</p>
          <p className="mt-1 text-[11px] text-tv-text-secondary">{activePartners} active</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Referrals</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalReferrals}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Converted Leads</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalConverted}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Revenue</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            ${MOCK_PARTNERS.reduce((sum, p) => sum + p.totalRevenue, 0).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Partners</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Partner Name</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Type</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Contact</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Referrals</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Converted</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Revenue</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Commission</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_PARTNERS.map((partner, idx) => {
                const statusColor =
                  partner.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : partner.status === 'pending'
                    ? 'bg-blue-500/10 text-blue-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const typeLabel =
                  partner.type === 'referral_network'
                    ? 'Referral Network'
                    : partner.type === 'strategic_partner'
                    ? 'Strategic Partner'
                    : partner.type === 'reseller'
                    ? 'Reseller'
                    : 'Other'
                return (
                  <tr
                    key={partner.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{partner.name}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{typeLabel}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {partner.contactName}
                      <br />
                      <span className="text-[10px]">{partner.contactEmail}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {partner.status.charAt(0).toUpperCase() + partner.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{partner.referralCount}</td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {partner.convertedLeads}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${partner.totalRevenue.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{partner.commissionRate}%</td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        View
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

