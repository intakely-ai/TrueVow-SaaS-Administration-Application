'use client'

import Link from 'next/link'

interface BillingDispute {
  id: string
  disputeNumber: string
  tenantId: string
  firmName: string
  invoiceId: string
  invoiceNumber: string
  amount: number
  reason: string
  status: 'open' | 'under_review' | 'resolved' | 'rejected'
  resolution?: string
  createdBy: string
  createdAt: string
  resolvedAt?: string
  assignedTo?: string
}

const MOCK_DISPUTES: BillingDispute[] = [
  {
    id: 'dispute-1',
    disputeNumber: 'DIS-2025-001',
    tenantId: 'tenant-1',
    firmName: 'Metro Legal Services',
    invoiceId: 'inv-123',
    invoiceNumber: 'INV-2025-001',
    amount: 87,
    reason: 'Booking marked as not qualified after 48 hours',
    status: 'resolved',
    resolution: 'Credit applied to account',
    createdBy: 'James Wilson',
    createdAt: '2025-01-16T10:00:00Z',
    resolvedAt: '2025-01-17T14:30:00Z',
    assignedTo: 'Billing Team',
  },
  {
    id: 'dispute-2',
    disputeNumber: 'DIS-2025-002',
    tenantId: 'tenant-2',
    firmName: 'Coastal Law Firm',
    invoiceId: 'inv-456',
    invoiceNumber: 'INV-2025-002',
    amount: 29,
    reason: 'Duplicate charge for same booking',
    status: 'under_review',
    createdBy: 'Maria Santos',
    createdAt: '2025-01-19T09:00:00Z',
    assignedTo: 'Billing Team',
  },
]

export default function BillingDisputesPage() {
  const openDisputes = MOCK_DISPUTES.filter((d) => d.status === 'open' || d.status === 'under_review').length
  const resolvedDisputes = MOCK_DISPUTES.filter((d) => d.status === 'resolved').length
  const totalDisputeAmount = MOCK_DISPUTES.reduce((sum, d) => sum + d.amount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/billing" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Billing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Disputes</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Billing Disputes</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage billing disputes, review tenant claims, and process refunds or credits.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Open Disputes</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{openDisputes}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Resolved</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{resolvedDisputes}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Dispute Amount</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">${totalDisputeAmount}</p>
        </div>
      </div>

      {/* Disputes Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Billing Disputes</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Dispute #</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Firm</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Invoice</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Amount</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Reason</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Assigned To</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Created</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_DISPUTES.map((dispute, idx) => {
                const statusColor =
                  dispute.status === 'resolved'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : dispute.status === 'under_review'
                    ? 'bg-blue-500/10 text-blue-300'
                    : dispute.status === 'rejected'
                    ? 'bg-red-500/10 text-red-300'
                    : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                return (
                  <tr
                    key={dispute.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{dispute.disputeNumber}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{dispute.firmName}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{dispute.invoiceNumber}</td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${dispute.amount}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      <span className="line-clamp-1 max-w-xs">{dispute.reason}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {dispute.status === 'under_review' ? 'Under Review' : dispute.status.charAt(0).toUpperCase() + dispute.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{dispute.assignedTo || '-'}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(dispute.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        Review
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

