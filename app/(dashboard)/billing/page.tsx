import { adminSupabase } from '@/lib/supabaseClient'
import { formatDate, formatCurrency } from '@/lib/utils/formatters'

export default async function BillingPage() {
  const { data: invoices } = await adminSupabase
    .from('billing_invoices')
    .select(
      'invoice_id, invoice_number, tenant_id, total_amount, status, due_date, created_at, core_tenants(firm_name)',
    )
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(50)

  const { data: payments } = await adminSupabase
    .from('billing_payments')
    .select(
      'payment_id, invoice_id, amount, status, payment_method, created_at, billing_invoices(invoice_number)',
    )
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(50)

  const totalRevenue =
    payments
      ?.filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + (p.amount || 0), 0) || 0

  const pendingInvoices = invoices?.filter((i) => i.status === 'pending').length || 0
  const overdueInvoices = invoices?.filter((i) => i.status === 'overdue').length || 0
  const totalInvoices = invoices?.length || 0

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Billing &amp; Revenue
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Monitor tenant invoices, payments, and overall SaaS revenue health.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            This month
          </button>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Create invoice
          </button>
        </div>
      </div>

      {/* Top stat cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total revenue (paid)
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {formatCurrency(totalRevenue)}
          </div>
          <div className="mt-1 text-xs text-tv-text-secondary">
            Completed payments across all tenants
          </div>
          <div className="mt-3 h-2 rounded-full bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary" />
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Pending invoices
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {pendingInvoices}
          </div>
          <div className="mt-1 text-xs text-tv-text-secondary">Awaiting payment</div>
          <div className="mt-3 h-2 rounded-full bg-tv-accent-warning/40" />
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Overdue invoices
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-danger">
            {overdueInvoices}
          </div>
          <div className="mt-1 text-xs text-tv-text-secondary">
            Require immediate follow‑up
          </div>
          <div className="mt-3 h-2 rounded-full bg-tv-accent-danger/40" />
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total invoices
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {totalInvoices}
          </div>
          <div className="mt-1 text-xs text-tv-text-secondary">
            Lifetime invoices in the system
          </div>
          <div className="mt-3 h-2 rounded-full bg-tv-border" />
        </div>
      </div>

      {/* Invoices + recent payments */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Invoices table */}
        <div className="xl:col-span-2 rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
          <div className="flex flex-col gap-3 border-b border-tv-border px-6 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-tv-text-primary">Invoices</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Track open, paid, and overdue invoices for every tenant.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary">
                All statuses
              </button>
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary">
                This month
              </button>
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary">
                High value
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-t border-tv-border text-sm">
              <thead className="bg-tv-bg-secondary">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Invoice #
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Tenant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Due date
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices && invoices.length > 0 ? (
                  invoices.map((invoice: any, idx: number) => (
                    <tr
                      key={invoice.invoice_id}
                      className={
                        'border-t border-tv-border transition-colors ' +
                        (idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent') +
                        ' hover:bg-tv-accent-primary/5'
                      }
                    >
                      <td className="whitespace-nowrap px-6 py-3 text-sm font-medium text-tv-text-primary">
                        {invoice.invoice_number}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                        {invoice.core_tenants?.firm_name || 'N/A'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                        {formatCurrency(invoice.total_amount || 0)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm">
                        <span
                          className={[
                            'inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold',
                            invoice.status === 'paid' &&
                              'bg-tv-accent-secondary/10 text-tv-accent-secondary',
                            invoice.status === 'overdue' &&
                              'bg-tv-accent-danger/10 text-tv-accent-danger',
                            invoice.status !== 'paid' &&
                              invoice.status !== 'overdue' &&
                              'bg-tv-accent-warning/10 text-tv-accent-warning',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {invoice.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                        {invoice.due_date ? formatDate(invoice.due_date) : 'N/A'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                    >
                      No invoices found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent payments */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
          <div className="border-b border-tv-border px-6 py-4">
            <h2 className="text-lg font-semibold text-tv-text-primary">Recent payments</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Latest successful and failed payment attempts.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-t border-tv-border text-sm">
              <thead className="bg-tv-bg-secondary">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Invoice #
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Method
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {payments && payments.length > 0 ? (
                  payments.map((payment: any, idx: number) => (
                    <tr
                      key={payment.payment_id}
                      className={
                        'border-t border-tv-border transition-colors ' +
                        (idx % 2 === 1 ? 'bg-black/0 dark:bg:white/5' : 'bg-transparent') +
                        ' hover:bg-tv-accent-primary/5'
                      }
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-tv-text-primary">
                        {payment.billing_invoices?.invoice_number || 'N/A'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-tv-text-primary">
                        {formatCurrency(payment.amount || 0)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-tv-text-secondary">
                        {payment.payment_method || 'N/A'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm">
                        <span
                          className={[
                            'inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold',
                            payment.status === 'completed' &&
                              'bg-tv-accent-secondary/10 text-tv-accent-secondary',
                            payment.status === 'failed' &&
                              'bg-tv-accent-danger/10 text-tv-accent-danger',
                            payment.status !== 'completed' &&
                              payment.status !== 'failed' &&
                              'bg-tv-accent-warning/10 text-tv-accent-warning',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {payment.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-tv-text-secondary">
                        {formatDate(payment.created_at)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-sm text-tv-text-secondary"
                    >
                      No payments found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
