'use client'

import { useEffect, useState } from 'react'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'

interface PrepaidBalance {
  balance_id: string
  tenant_id: string
  total_credits: number
  used_credits: number
  available_credits: number
  core_tenants?: {
    firm_name: string
  }
}

interface PrepaidCredit {
  credit_id: string
  tenant_id: string
  credit_amount: number
  credit_type: string
  purchased_at: string
  expires_at?: string
  used_amount: number
  remaining_amount: number
  status: string
}

export default function PrepaidBillingPage() {
  const [balances, setBalances] = useState<PrepaidBalance[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchBalances()
  }, [])

  async function fetchBalances() {
    try {
      // Get all tenants with prepaid balances
      const response = await fetch('/api/v1/billing/prepaid/credits')
      const data = await response.json()
      
      // Group by tenant and calculate balances
      const tenantMap = new Map<string, { credits: PrepaidCredit[], total: number, used: number }>()
      
      data.credits?.forEach((credit: PrepaidCredit) => {
        if (!tenantMap.has(credit.tenant_id)) {
          tenantMap.set(credit.tenant_id, { credits: [], total: 0, used: 0 })
        }
        const tenant = tenantMap.get(credit.tenant_id)!
        tenant.credits.push(credit)
        tenant.total += credit.credit_amount
        tenant.used += credit.used_amount
      })

      // Convert to balance format
      const balanceList: PrepaidBalance[] = Array.from(tenantMap.entries()).map(([tenantId, data]) => ({
        balance_id: tenantId,
        tenant_id: tenantId,
        total_credits: data.total,
        used_credits: data.used,
        available_credits: data.total - data.used
      }))

      setBalances(balanceList)
    } catch (error) {
      console.error('Error fetching prepaid balances:', error)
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

  const totalCredits = balances.reduce((sum, b) => sum + b.total_credits, 0)
  const totalUsed = balances.reduce((sum, b) => sum + b.used_credits, 0)
  const totalAvailable = balances.reduce((sum, b) => sum + b.available_credits, 0)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Prepaid Billing
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage prepaid credits and balances for tenants
          </p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Purchase Credits
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total Credits Purchased
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {formatCurrency(totalCredits)}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total Credits Used
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {formatCurrency(totalUsed)}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Available Credits
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
            {formatCurrency(totalAvailable)}
          </div>
        </div>
      </div>

      {/* Balances Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="border-b border-tv-border px-6 py-4">
          <h2 className="text-lg font-semibold text-tv-text-primary">Tenant Balances</h2>
          <p className="mt-1 text-xs text-tv-text-secondary">
            Prepaid credit balances for each tenant
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Tenant
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Total Credits
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Used
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Available
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {balances.length > 0 ? (
                balances.map((balance, idx) => (
                  <tr
                    key={balance.balance_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {balance.core_tenants?.firm_name || balance.tenant_id}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {formatCurrency(balance.total_credits)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatCurrency(balance.used_credits)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-accent-secondary">
                      {formatCurrency(balance.available_credits)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <Link
                        href={`/billing/prepaid/${balance.tenant_id}`}
                        className="text-tv-accent-primary hover:underline text-xs"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                  >
                    No prepaid balances found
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

