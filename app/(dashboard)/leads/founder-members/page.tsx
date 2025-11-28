'use client'

import { useState } from 'react'
import Link from 'next/link'

interface FounderMember {
  id: string
  tenantId: string
  firmName: string
  contactName: string
  contactEmail: string
  status: 'active' | 'inactive' | 'suspended'
  startDate: string
  monthlyFreeBookings: number
  usedBookings: number
  paidBookings: number
  settlementContributions: number
  referredAttorneys: number
  convertedAttorneys: number
  activityStatus: 'active' | 'at_risk' | 'inactive'
  lastActivity: string
}

const MOCK_FOUNDER_MEMBERS: FounderMember[] = [
  {
    id: 'founder-1',
    tenantId: 'tenant-1',
    firmName: 'Metro Legal Services',
    contactName: 'James Wilson',
    contactEmail: 'james@metrolegal.com',
    status: 'active',
    startDate: '2024-06-01',
    monthlyFreeBookings: 3,
    usedBookings: 2,
    paidBookings: 8,
    settlementContributions: 1,
    referredAttorneys: 2,
    convertedAttorneys: 1,
    activityStatus: 'active',
    lastActivity: '2025-01-18',
  },
  {
    id: 'founder-2',
    tenantId: 'tenant-2',
    firmName: 'Coastal Law Firm',
    contactName: 'Maria Santos',
    contactEmail: 'maria@coastallaw.com',
    status: 'active',
    startDate: '2024-08-15',
    monthlyFreeBookings: 3,
    usedBookings: 3,
    paidBookings: 5,
    settlementContributions: 0,
    referredAttorneys: 0,
    convertedAttorneys: 0,
    activityStatus: 'at_risk',
    lastActivity: '2024-12-20',
  },
]

export default function FounderMembersPage() {
  const [selectedStatus, setSelectedStatus] = useState<string>('all')

  const filteredMembers =
    selectedStatus === 'all'
      ? MOCK_FOUNDER_MEMBERS
      : MOCK_FOUNDER_MEMBERS.filter((m) => m.status === selectedStatus)

  const activeMembers = MOCK_FOUNDER_MEMBERS.filter((m) => m.status === 'active').length
  const totalFreeBookings = MOCK_FOUNDER_MEMBERS.reduce((sum, m) => sum + m.monthlyFreeBookings, 0)
  const totalPaidBookings = MOCK_FOUNDER_MEMBERS.reduce((sum, m) => sum + m.paidBookings, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/leads" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Leads
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Founder Members</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Founding Members</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage founding member cohorts with discounted pricing, monthly free credits, and activity tracking.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + Add Founder Member
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Founding Members</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_FOUNDER_MEMBERS.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active Members</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeMembers}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Monthly Free Bookings</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalFreeBookings}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Paid Bookings</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalPaidBookings}</p>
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

      {/* Founder Members Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Founding Members</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Contact</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Activity</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Start Date</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Free Bookings</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Paid Bookings</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Referrals</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Last Activity</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member, idx) => {
                const statusColor =
                  member.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : member.status === 'suspended'
                    ? 'bg-red-500/10 text-red-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const activityColor =
                  member.activityStatus === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : member.activityStatus === 'at_risk'
                    ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                return (
                  <tr
                    key={member.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{member.firmName}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      <div>
                        <p className="font-medium">{member.contactName}</p>
                        <p className="text-[11px] text-tv-text-secondary/70">{member.contactEmail}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {member.status.charAt(0).toUpperCase() + member.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${activityColor}`}>
                        {member.activityStatus === 'at_risk' ? 'At Risk' : member.activityStatus.charAt(0).toUpperCase() + member.activityStatus.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(member.startDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {member.usedBookings} / {member.monthlyFreeBookings}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {member.paidBookings}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {member.convertedAttorneys} / {member.referredAttorneys}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(member.lastActivity).toLocaleDateString()}
                    </td>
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
