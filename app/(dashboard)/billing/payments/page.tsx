'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Payment {
  id: string
  invoiceId: string
  invoiceNumber: string
  tenantId: string
  firmName: string
  amount: number
  status: 'completed' | 'pending' | 'failed' | 'refunded'
  paymentMethod: 'credit_card' | 'ach' | 'wire' | 'check'
  transactionId?: string
  processedAt?: string
  failedAt?: string
  failureReason?: string
}

const MOCK_PAYMENTS: Payment[] = [
  {
    id: 'payment-1',
    invoiceId: 'inv-123',
    invoiceNumber: 'INV-2025-001',
    tenantId: 'tenant-1',
    firmName: 'Metro Legal Services',
    amount: 171,
    status: 'completed',
    paymentMethod: 'credit_card',
    transactionId: 'txn_abc123',
    processedAt: '2025-01-15T10:30:00Z',
  },
  {
    id: 'payment-2',
    invoiceId: 'inv-456',
    invoiceNumber: 'INV-2025-002',
    tenantId: 'tenant-2',
    firmName: 'Coastal Law Firm',
    amount: 232,
    status: 'failed',
    paymentMethod: 'credit_card',
    transactionId: 'txn_xyz789',
    failedAt: '2025-01-18T14:20:00Z',
    failureReason: 'Insufficient funds',
  },
  {
    id: 'payment-3',
    invoiceId: 'inv-789',
    invoiceNumber: 'INV-2025-003',
    tenantId: 'tenant-3',
    firmName: 'Summit Injury Law',
    amount: 0,
    status: 'completed',
    paymentMethod: 'credit_card',
    processedAt: '2025-01-01T00:00:00Z',
  },
]

export default function PaymentsPage() {
  const [selectedStatus, setSelectedStatus] = useState<string>('all')

  const filteredPayments =
    selectedStatus === 'all'
      ? MOCK_PAYMENTS
      : MOCK_PAYMENTS.filter((p) => p.status === selectedStatus)

  const totalRevenue = MOCK_PAYMENTS.filter((p) => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0)
  const pendingPayments = MOCK_PAYMENTS.filter((p) => p.status === 'pending').length
  const failedPayments = MOCK_PAYMENTS.filter((p) => p.status === 'failed').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/billing" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Billing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Payments</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Payment Tracking</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor payment transactions, track failed payments, and manage payment methods.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Revenue</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">${totalRevenue.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Completed Payments</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {MOCK_PAYMENTS.filter((p) => p.status === 'completed').length}
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Pending</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{pendingPayments}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Failed</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{failedPayments}</p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {['all', 'completed', 'pending', 'failed', 'refunded'].map((status) => (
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

      {/* Payments Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Payment Transactions</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Invoice</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Firm</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Amount</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Payment Method</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Transaction ID</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Processed</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((payment, idx) => {
                const statusColor =
                  payment.status === 'completed'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : payment.status === 'pending'
                    ? 'bg-blue-500/10 text-blue-300'
                    : payment.status === 'failed'
                    ? 'bg-red-500/10 text-red-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const methodLabel =
                  payment.paymentMethod === 'credit_card'
                    ? 'Credit Card'
                    : payment.paymentMethod === 'ach'
                    ? 'ACH'
                    : payment.paymentMethod === 'wire'
                    ? 'Wire Transfer'
                    : 'Check'
                return (
                  <tr
                    key={payment.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{payment.invoiceNumber}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{payment.firmName}</td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${payment.amount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{methodLabel}</td>
                    <td className="px-4 py-3">
                      {payment.transactionId ? (
                        <code className="rounded bg-tv-bg-primary px-2 py-1 text-[10px] text-tv-text-primary">
                          {payment.transactionId}
                        </code>
                      ) : (
                        <span className="text-tv-text-secondary/50">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {payment.processedAt
                        ? new Date(payment.processedAt).toLocaleDateString()
                        : payment.failedAt
                        ? new Date(payment.failedAt).toLocaleDateString()
                        : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          View
                        </button>
                        {payment.status === 'failed' && (
                          <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                            Retry
                          </button>
                        )}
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

