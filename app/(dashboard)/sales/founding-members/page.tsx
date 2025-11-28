'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils/formatters'

interface FoundingMember {
  founding_member_id: string
  tenant_id: string
  membership_status: string
  application_date: string
  activation_date?: string
  is_paid_member: boolean
  has_settlement_contribution: boolean
  referral_count: number
  referral_requirement: number
  activity_requirement_met: boolean
  booking_price: number
  monthly_free_bookings: number
  intake_services_opted_in: boolean
  settle_services_opted_in: boolean
  draft_services_opted_in: boolean
  web_voice_chatbot_opted_in: boolean
  connect_services_opted_in: boolean
  core_tenants?: {
    firm_name: string
  }
}

export default function FoundingMembersPage() {
  const [members, setMembers] = useState<FoundingMember[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'active' | 'pending'>('all')

  useEffect(() => {
    fetchMembers()
  }, [filter])

  async function fetchMembers() {
    try {
      const url = filter === 'all'
        ? '/api/v1/sales/founding-members'
        : `/api/v1/sales/founding-members?membership_status=${filter}`
      
      const response = await fetch(url)
      const data = await response.json()
      setMembers(data.founding_members || [])
    } catch (error) {
      console.error('Error fetching founding members:', error)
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

  const active = members.filter(m => m.membership_status === 'active').length
  const pending = members.filter(m => m.membership_status === 'pending').length

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Founding Members
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage Founding Member program: $19/booking, 3 free bookings/month, referral requirements
          </p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + New Application
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Active Members
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
            {active}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Pending Applications
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {pending}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'all'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('active')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'active'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setFilter('pending')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'pending'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Pending
        </button>
      </div>

      {/* Members Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Firm
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Eligibility
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Referrals
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Booking Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Applied
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Services
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {members.length > 0 ? (
                members.map((member, idx) => (
                  <tr
                    key={member.founding_member_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {member.core_tenants?.firm_name || member.tenant_id.substring(0, 8)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        member.membership_status === 'active'
                          ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                          : member.membership_status === 'pending'
                          ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                          : 'bg-tv-accent-danger/10 text-tv-accent-danger'
                      }`}>
                        {member.membership_status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      <div className="text-xs">
                        <div>Paid: {member.is_paid_member ? '✓' : '✗'}</div>
                        <div>Settlement: {member.has_settlement_contribution ? '✓' : '✗'}</div>
                        <div>Activity: {member.activity_requirement_met ? '✓' : '✗'}</div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {member.referral_count} / {member.referral_requirement}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-accent-primary">
                      ${member.booking_price.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(member.application_date)}
                    </td>
                    <td className="px-6 py-3 text-sm text-tv-text-secondary">
                      <div className="flex flex-wrap gap-1 text-xs">
                        <span className={`inline-flex rounded-pill px-1.5 py-0.5 ${member.intake_services_opted_in ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary' : 'bg-tv-border/50 text-tv-text-secondary'}`}>
                          Intake
                        </span>
                        <span className={`inline-flex rounded-pill px-1.5 py-0.5 ${member.settle_services_opted_in ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary' : 'bg-tv-border/50 text-tv-text-secondary'}`}>
                          Settle
                        </span>
                        <span className={`inline-flex rounded-pill px-1.5 py-0.5 ${member.draft_services_opted_in ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary' : 'bg-tv-border/50 text-tv-text-secondary'}`}>
                          Draft
                        </span>
                        <span className={`inline-flex rounded-pill px-1.5 py-0.5 ${member.web_voice_chatbot_opted_in ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary' : 'bg-tv-border/50 text-tv-text-secondary'}`}>
                          Voice
                        </span>
                        <span className={`inline-flex rounded-pill px-1.5 py-0.5 ${member.connect_services_opted_in ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary' : 'bg-tv-border/50 text-tv-text-secondary'}`}>
                          Connect
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <Link
                        href={`/sales/founding-members/${member.founding_member_id}`}
                        className="text-tv-accent-primary hover:underline text-xs"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-6 text-center text-sm text-tv-text-secondary">
                    No founding members found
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

