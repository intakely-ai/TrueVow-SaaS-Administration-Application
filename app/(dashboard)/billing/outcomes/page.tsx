'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'

interface OutcomeTracking {
  outcome_id: string
  tenant_id: string
  outcome_type: string
  booking_date?: string
  qualification_rating?: string
  case_value?: number
  billing_amount: number
  is_billable: boolean
  is_free_allocation_used: boolean
  created_at: string
}

export default function OutcomesBillingPage() {
  const [outcomes, setOutcomes] = useState<OutcomeTracking[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'qualified_booking' | 'closed_case'>('all')

  useEffect(() => {
    fetchOutcomes()
  }, [filter])

  async function fetchOutcomes() {
    try {
      const url = filter === 'all'
        ? '/api/v1/billing/outcomes/tracking'
        : `/api/v1/billing/outcomes/tracking?outcome_type=${filter}`
      
      const response = await fetch(url)
      const data = await response.json()
      setOutcomes(data.outcomes || [])
    } catch (error) {
      console.error('Error fetching outcomes:', error)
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

  const qualifiedBookings = outcomes.filter(o => o.outcome_type === 'qualified_booking' && o.is_billable).length
  const freeBookingsUsed = outcomes.filter(o => o.is_free_allocation_used).length
  const totalBillable = outcomes.filter(o => o.is_billable).reduce((sum, o) => sum + parseFloat(o.billing_amount.toString()), 0)

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Outcome-Based Billing
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Track qualified bookings and closed cases for pay-per-outcome billing
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/billing/outcomes/invoices"
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            View Invoices
          </Link>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Track Outcome
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Billable Bookings
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {qualifiedBookings}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Free Bookings Used
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
            {freeBookingsUsed}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total Billable
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {formatCurrency(totalBillable)}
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
          onClick={() => setFilter('qualified_booking')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'qualified_booking'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Qualified Bookings
        </button>
        <button
          onClick={() => setFilter('closed_case')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'closed_case'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Closed Cases
        </button>
      </div>

      {/* Outcomes Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Rating/Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Billing Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {outcomes.length > 0 ? (
                outcomes.map((outcome, idx) => (
                  <tr
                    key={outcome.outcome_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {outcome.outcome_type.replace('_', ' ')}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {outcome.booking_date ? formatDate(outcome.booking_date) : 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {outcome.qualification_rating || (outcome.case_value ? formatCurrency(outcome.case_value) : 'N/A')}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {outcome.is_billable ? formatCurrency(outcome.billing_amount) : 'Free'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        outcome.is_free_allocation_used
                          ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                          : outcome.is_billable
                          ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                          : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                      }`}>
                        {outcome.is_free_allocation_used ? 'Free' : outcome.is_billable ? 'Billable' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-sm text-tv-text-secondary">
                    No outcomes found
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

