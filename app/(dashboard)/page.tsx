import Link from 'next/link'
import { adminSupabase } from '@/lib/supabaseClient'
import { TenantGrowthChart } from '@/components/charts/TenantGrowthChart'
import { formatCurrency } from '@/lib/utils/formatters'

export default async function DashboardPage() {
  const { data: tenants } = await adminSupabase
    .from('core_tenants')
    .select('tenant_id, firm_name, status')
    .eq('deleted_at', null)
    .limit(10)

  const { data: subscriptions } = await adminSupabase
    .from('subscriptions')
    .select('subscription_id, status')
    .eq('deleted_at', null)

  const stats = {
    totalTenants: tenants?.length || 0,
    activeTenants: tenants?.filter((t) => t.status === 'active').length || 0,
    totalSubscriptions: subscriptions?.length || 0,
    activeSubscriptions: subscriptions?.filter((s) => s.status === 'active').length || 0,
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">SaaS Overview</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            High‑level view of tenants, subscriptions, and platform health.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <Link
            href="/analytics"
            className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]"
          >
            View analytics
          </Link>
        </div>
      </div>

      {/* Top metrics row */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {/* Active tenants / progress */}
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Active tenants
            </div>
            <span className="rounded-pill bg-tv-accent-secondary/15 px-2 py-0.5 text-[10px] font-medium text-tv-accent-secondary">
              This month
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-semibold text-tv-text-primary">
              {stats.activeTenants}
            </span>
            <span className="text-xs text-tv-text-secondary">
              / {stats.totalTenants || '–'} tenants
            </span>
          </div>
          <div className="mt-3 h-10 rounded-md bg-gradient-to-r from-tv-accent-primary via-tv-accent-secondary to-tv-accent-primary opacity-80" />
        </div>

        {/* Active subscriptions */}
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Active subscriptions
            </div>
            <span className="rounded-pill bg-tv-accent-secondary/15 px-2 py-0.5 text-[10px] font-medium text-tv-accent-secondary">
              Live
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {stats.activeSubscriptions}
          </div>
          <div className="mt-3 flex gap-1">
            <div className="h-2 flex-1 rounded-full bg-tv-accent-primary/70" />
            <div className="h-2 flex-1 rounded-full bg-tv-accent-secondary/70" />
            <div className="h-2 flex-1 rounded-full bg-tv-accent-warning/70" />
          </div>
        </div>

        {/* Total tenants */}
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Total tenants
            </div>
            <span className="rounded-pill bg-tv-accent-primary/10 px-2 py-0.5 text-[10px] font-medium text-tv-accent-primary">
              All time
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {stats.totalTenants}
          </div>
          <p className="mt-2 text-[11px] text-tv-text-secondary">
            Law firms that have ever been onboarded into the TrueVow tenant app.
          </p>
        </div>

        {/* MRR placeholder / product highlight */}
        <div className="rounded-lg border border-tv-border bg-gradient-to-br from-tv-accent-primary/20 to-tv-accent-primary/5 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-tv-text-primary">
                Revenue focus
              </div>
              <div className="text-xs text-tv-text-secondary">Estimated MRR</div>
            </div>
            <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-primary">
              Monthly ▾
            </button>
          </div>
          <p className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {formatCurrency(0)}
          </p>
          <p className="mt-1 text-[11px] text-tv-text-secondary">
            Hook this card to Stripe or your billing engine when ready.
          </p>
        </div>
      </section>

      {/* Middle row: chart + Today shortcuts */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-tv-text-primary">Tenant growth</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Trend of active tenants over the last 7 months.
              </p>
            </div>
            <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs text-tv-text-secondary hover:bg-tv-bg-primary">
              Month ▾
            </button>
          </div>
          <div className="mt-4 h-64">
            <TenantGrowthChart />
          </div>
        </div>

        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-tv-text-primary">Today</h2>
          <p className="mt-1 text-xs text-tv-text-secondary">
            Shortcuts for the most important admin workflows.
          </p>
          <div className="mt-4 space-y-3 text-sm">
            <Link
              href="/leads"
              className="block rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-tv-text-secondary hover:bg-tv-bg-secondary"
            >
              Review new leads & pipeline
            </Link>
            <Link
              href="/billing"
              className="block rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-tv-text-secondary hover:bg-tv-bg-secondary"
            >
              Check overdue invoices
            </Link>
            <Link
              href="/analytics"
              className="block rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-tv-text-secondary hover:bg-tv-bg-secondary"
            >
              View subscription analytics
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom row: Recent tenants table */}
      <section className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-tv-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-tv-text-primary">Recent tenants</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Firms that have been created most recently in the system.
            </p>
          </div>
          <Link
            href="/tenants"
            className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
          >
            View all tenants
          </Link>
        </div>

        <div className="mt-4">
          {tenants && tenants.length > 0 ? (
            <div className="space-y-3">
              {tenants.map((tenant: any, idx: number) => (
                <div
                  key={tenant.tenant_id}
                  className={
                    'grid grid-cols-1 items-center gap-3 rounded-lg border border-tv-border px-4 py-3 text-sm transition-colors md:grid-cols-4 ' +
                    (idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-tv-bg-primary') +
                    ' hover:bg-tv-accent-primary/5'
                  }
                >
                  <div>
                    <p className="font-medium text-tv-text-primary">{tenant.firm_name}</p>
                    <p className="mt-1 text-[11px] text-tv-text-secondary">
                      Tenant ID: {tenant.tenant_id}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium uppercase text-tv-text-secondary">
                      Status
                    </span>
                    <div className="mt-1">
                      <span
                        className={[
                          'inline-flex rounded-pill px-2 py-0.5 text-xs font-medium',
                          tenant.status === 'active' &&
                            'bg-tv-accent-secondary/10 text-tv-accent-secondary',
                          tenant.status === 'suspended' &&
                            'bg-tv-accent-danger/10 text-tv-accent-danger',
                          tenant.status !== 'active' &&
                            tenant.status !== 'suspended' &&
                            'bg-tv-accent-warning/10 text-tv-accent-warning',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {tenant.status}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-tv-text-secondary">
                    Plan details will appear here once billing is wired.
                  </div>
                  <div className="flex justify-end">
                    <Link
                      href={`/tenants/${tenant.tenant_id}`}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Open tenant →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-tv-text-secondary">No tenants found</p>
          )}
        </div>
      </section>
    </div>
  )
}


