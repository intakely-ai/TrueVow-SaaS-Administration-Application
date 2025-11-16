'use client'

export default function ModulesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Modules</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          High-level view of product modules (Intake today, Draft / Settle / Connect reserved) and
          how they apply across tenants. This page is a SaaS Admin control surface only; no case or
          matter data is shown here.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          {
            key: 'intake',
            title: 'Intake',
            status: 'Live',
            description:
              'Deterministic FSM-based intake across phone, web chat, and web voice for enrolled tenants.',
          },
          {
            key: 'draft',
            title: 'Draft',
            status: 'Reserved',
            description:
              'Future module for structured draft generation using deterministic templates and rules (no LLM).',
          },
          {
            key: 'settle',
            title: 'Settle',
            status: 'Reserved',
            description:
              'Future module for deterministic offer workflows and negotiation tracking, scoped per tenant.',
          },
          {
            key: 'connect',
            title: 'Connect',
            status: 'Reserved',
            description:
              'Future module for referral routing to partner firms and networks with full auditability.',
          },
        ].map((module) => (
          <div
            key={module.key}
            className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-tv-text-primary">{module.title}</h2>
                <span
                  className={`rounded-pill px-2 py-[2px] text-[10px] ${
                    module.status === 'Live'
                      ? 'bg-tv-accent-secondary/20 text-tv-accent-secondary'
                      : 'bg-tv-bg-primary text-tv-text-secondary'
                  }`}
                >
                  {module.status}
                </span>
              </div>
              <p className="mt-2 text-xs text-tv-text-secondary">{module.description}</p>
            </div>
            <p className="mt-3 text-[11px] text-tv-text-secondary">
              Configuration for each module lives primarily in Settings (Profile, Integrations,
              Compliance, Notifications, Billing). This Modules page is an overview for rollout and
              governance.
            </p>
          </div>
        ))}
      </section>
    </div>
  )
}


