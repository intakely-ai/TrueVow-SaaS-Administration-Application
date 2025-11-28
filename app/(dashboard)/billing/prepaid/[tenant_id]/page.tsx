'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'

interface PrepaidBalance {
  balance_id: string
  tenant_id: string
  total_credits: number
  used_credits: number
  available_credits: number
}

interface PrepaidCredit {
  credit_id: string
  credit_amount: number
  credit_type: string
  purchased_at: string
  expires_at?: string
  used_amount: number
  remaining_amount: number
  status: string
  notes?: string
}

export default function TenantPrepaidPage() {
  const params = useParams()
  const tenantId = params.tenant_id as string

  const [balance, setBalance] = useState<PrepaidBalance | null>(null)
  const [credits, setCredits] = useState<PrepaidCredit[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (tenantId) {
      fetchData()
    }
  }, [tenantId])

  async function fetchData() {
    try {
      const [balanceResponse, creditsResponse] = await Promise.all([
        fetch(`/api/v1/billing/prepaid/balance/${tenantId}`),
        fetch(`/api/v1/billing/prepaid/credits?tenant_id=${tenantId}`)
      ])

      const balanceData = await balanceResponse.json()
      const creditsData = await creditsResponse.json()

      setBalance(balanceData.balance)
      setCredits(creditsData.credits || [])
    } catch (error) {
      console.error('Error fetching prepaid data:', error)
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
      <div className="flex items-center gap-4">
        <Link href="/billing/prepaid" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Prepaid Balance Details
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Tenant ID: {tenantId}
          </p>
        </div>
      </div>

      {/* Balance Summary */}
      {balance && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Total Credits
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
              {formatCurrency(balance.total_credits)}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Used Credits
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
              {formatCurrency(balance.used_credits)}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Available Credits
            </div>
            <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
              {formatCurrency(balance.available_credits)}
            </div>
          </div>
        </div>
      )}

      {/* Credits Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="border-b border-tv-border px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-tv-text-primary">Credit History</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              All prepaid credits purchased and used
            </p>
          </div>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Purchase Credits
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Purchased
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Expires
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Used
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Remaining
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {credits.length > 0 ? (
                credits.map((credit, idx) => (
                  <tr
                    key={credit.credit_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {formatCurrency(credit.credit_amount)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {credit.credit_type}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(credit.purchased_at)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {credit.expires_at ? formatDate(credit.expires_at) : 'Never'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatCurrency(credit.used_amount)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-accent-secondary">
                      {formatCurrency(credit.remaining_amount)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span
                        className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                          credit.status === 'active'
                            ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                            : credit.status === 'depleted'
                            ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                            : 'bg-tv-accent-danger/10 text-tv-accent-danger'
                        }`}
                      >
                        {credit.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                  >
                    No credits found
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

