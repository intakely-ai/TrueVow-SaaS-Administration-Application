import { ReactNode } from 'react'

type LeadStageId = 'new' | 'contacted' | 'qualified' | 'proposal' | 'won'

const STAGES: { id: LeadStageId; label: string }[] = [
  { id: 'new',        label: 'New' },
  { id: 'contacted',  label: 'Contacted' },
  { id: 'qualified',  label: 'Qualified' },
  { id: 'proposal',   label: 'Proposal Sent' },
  { id: 'won',        label: 'Won' },
]

type Lead = {
  id: string
  stage: LeadStageId
  firm: string
  contactName: string
  email: string
  phone: string
  source: string
  value: string
  owner: string
  lastActivity: string
}

const MOCK_LEADS: Lead[] = [
  {
    id: '1',
    stage: 'new',
    firm: 'Bright Justice LLP',
    contactName: 'Tanya Robertson',
    email: 'tanya@brightjustice.com',
    phone: '(415) 555‑0114',
    source: 'Website form',
    value: '$3,500 MRR',
    owner: 'Alex',
    lastActivity: 'New intake submitted',
  },
  {
    id: '2',
    stage: 'contacted',
    firm: 'Summit Injury Law',
    contactName: 'Kathryn Richards',
    email: 'kathryn@summitinjury.com',
    phone: '(213) 555‑0123',
    source: 'Phone call',
    value: '$2,200 MRR',
    owner: 'Jordan',
    lastActivity: 'Discovery call scheduled',
  },
]

function StagePill({ label, count }: { label: string; count: number }) {
  return (
    <div className="mb-3 flex items-center justify-between rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 shadow-sm">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
        {label}
      </span>
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-tv-accent-primary/15 text-xs font-semibold text-tv-accent-primary">
        {count}
      </span>
    </div>
  )
}

function LeadCard({ lead }: { lead: Lead }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
            {lead.firm}
          </p>
          <p className="mt-1 text-sm font-semibold text-tv-text-primary">
            {lead.contactName}
          </p>
        </div>
        <span className="inline-flex items-center rounded-pill bg-tv-accent-primary/15 px-2.5 py-1 text-xs font-medium text-tv-accent-primary">
          {lead.value}
        </span>
      </div>

      <div className="space-y-1 text-xs text-tv-text-secondary">
        <p>{lead.email}</p>
        <p>{lead.phone}</p>
        <p className="mt-1 flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-tv-accent-secondary" />
          {lead.source}
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-tv-border pt-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-tv-bg-primary text-[10px] font-medium text-tv-text-primary">
            {lead.owner.charAt(0).toUpperCase()}
          </div>
          <span className="text-xs text-tv-text-secondary">
            Owner{' '}
            <span className="font-medium text-tv-text-primary">{lead.owner}</span>
          </span>
        </div>
        <span className="text-[11px] text-tv-text-secondary">{lead.lastActivity}</span>
      </div>
    </div>
  )
}

export default function LeadsPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Leads &amp; Sales Pipeline
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Central view of all inbound law firm leads across marketing, phone, and social.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Add lead
          </button>
        </div>
      </div>

      {/* Filters row */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        {[
          { label: 'Date range', value: 'Last 30 days' },
          { label: 'Source', value: 'All sources' },
          { label: 'Owner', value: 'All team members' },
          { label: 'Sort', value: 'By activity' },
        ].map((f) => (
          <div key={f.label} className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
              {f.label}
            </span>
            <button className="inline-flex items-center justify-between rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-2 text-xs text-tv-text-secondary hover:bg-tv-bg-primary">
              <span>{f.value}</span>
              <span className="text-[9px]">▾</span>
            </button>
          </div>
        ))}
      </div>

      {/* Kanban board */}
      <div className="overflow-x-auto">
        <div className="flex min-w-max gap-5 pb-4">
          {STAGES.map((stage) => {
            const stageLeads = MOCK_LEADS.filter((l) => l.stage === stage.id)
            return (
              <div key={stage.id} className="w-80 flex-shrink-0">
                <StagePill label={stage.label} count={stageLeads.length} />
                <div className="space-y-3">
                  {stageLeads.length > 0 ? (
                    stageLeads.map((lead) => <LeadCard key={lead.id} lead={lead} />)
                  ) : (
                    <div className="flex items-center justify-center rounded-lg border border-dashed border-tv-border px-3 py-6 text-xs text-tv-text-secondary">
                      No leads in this stage yet
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
