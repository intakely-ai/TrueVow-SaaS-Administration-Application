'use client'

import { useState } from 'react'
import Link from 'next/link'

interface SalesLead {
  id: string
  firmName: string
  contactName: string
  email: string
  phone: string
  source: string
  value: string
  owner: string
  stage: 'inbound' | 'outbound' | 'approved' | 'converted' | 'rejected'
  approvalStatus: 'pending' | 'approved' | 'rejected'
  conversionDate?: string
  tenantId?: string
  notes?: string
}

const MOCK_SALES_LEADS: SalesLead[] = [
  {
    id: 'sales-1',
    firmName: 'Bright Justice LLP',
    contactName: 'Tanya Robertson',
    email: 'tanya@brightjustice.com',
    phone: '(415) 555-0114',
    source: 'Website form',
    value: '$3,500 MRR',
    owner: 'Alex',
    stage: 'inbound',
    approvalStatus: 'pending',
    notes: 'Interested in Intake module, 15 attorneys',
  },
  {
    id: 'sales-2',
    firmName: 'Summit Injury Law',
    contactName: 'Kathryn Richards',
    email: 'kathryn@summitinjury.com',
    phone: '(213) 555-0123',
    source: 'Phone call',
    value: '$2,200 MRR',
    owner: 'Jordan',
    stage: 'outbound',
    approvalStatus: 'approved',
    notes: 'Cold outreach, scheduled demo',
  },
  {
    id: 'sales-3',
    firmName: 'Metro Legal Services',
    contactName: 'James Wilson',
    email: 'james@metrolegal.com',
    phone: '(714) 555-0124',
    source: 'Referral',
    value: '$3,000 MRR',
    owner: 'Alex',
    stage: 'inbound',
    approvalStatus: 'approved',
    conversionDate: '2025-01-15',
    tenantId: 'tenant-123',
  },
]

export default function SalesPage() {
  const [selectedLead, setSelectedLead] = useState<SalesLead | null>(null)
  const [showApprovalModal, setShowApprovalModal] = useState(false)

  const pendingApprovals = MOCK_SALES_LEADS.filter((l) => l.approvalStatus === 'pending')
  const approvedLeads = MOCK_SALES_LEADS.filter((l) => l.approvalStatus === 'approved')
  const convertedLeads = MOCK_SALES_LEADS.filter((l) => l.stage === 'converted')

  function handleApproveLead(lead: SalesLead) {
    setSelectedLead(lead)
    setShowApprovalModal(true)
  }

  function handleConvertToTenant(lead: SalesLead) {
    // This would trigger the tenant creation workflow
    console.log('Converting lead to tenant:', lead.id)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/leads" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Leads
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Sales</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Sales Workflow</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Approve leads and convert them to TrueVow tenant accounts.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Pending Approval</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{pendingApprovals.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Approved</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{approvedLeads.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Converted</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{convertedLeads.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Pipeline Value</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            ${MOCK_SALES_LEADS.reduce((sum, l) => {
              const value = parseInt(l.value.replace(/[^0-9]/g, ''))
              return sum + value
            }, 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Pending Approvals Section */}
      {pendingApprovals.length > 0 && (
        <div className="rounded-lg border border-tv-accent-warning/30 bg-tv-accent-warning/10 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-tv-text-primary">
              Pending Approvals ({pendingApprovals.length})
            </h2>
          </div>
          <div className="space-y-3">
            {pendingApprovals.map((lead) => (
              <div
                key={lead.id}
                className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-tv-text-primary">{lead.firmName}</h3>
                    <p className="mt-1 text-xs text-tv-text-secondary">
                      Contact: {lead.contactName} • {lead.email} • {lead.phone}
                    </p>
                    <p className="mt-1 text-xs text-tv-text-secondary">
                      Source: {lead.source} • Value: {lead.value} • Owner: {lead.owner}
                    </p>
                    {lead.notes && (
                      <p className="mt-2 text-xs text-tv-text-secondary">
                        <span className="font-medium">Notes:</span> {lead.notes}
                      </p>
                    )}
                  </div>
                  <div className="ml-4 flex gap-2">
                    <button
                      onClick={() => handleApproveLead(lead)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Approve
                    </button>
                    <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Approved Leads Ready for Conversion */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Approved Leads</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Firm Name</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Contact</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Source</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Stage</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Value</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Owner</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {approvedLeads.map((lead, idx) => {
                const stageColor =
                  lead.stage === 'inbound'
                    ? 'bg-blue-500/10 text-blue-300'
                    : lead.stage === 'outbound'
                    ? 'bg-purple-500/10 text-purple-300'
                    : lead.stage === 'converted'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                return (
                  <tr
                    key={lead.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{lead.firmName}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{lead.contactName}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{lead.source}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${stageColor}`}>
                        {lead.stage.charAt(0).toUpperCase() + lead.stage.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">{lead.value}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{lead.owner}</td>
                    <td className="px-4 py-3">
                      {lead.tenantId ? (
                        <span className="inline-flex items-center gap-1 rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] font-semibold text-emerald-300">
                          ✓ Converted
                        </span>
                      ) : (
                        <span className="inline-flex rounded-pill bg-blue-500/10 px-2 py-[2px] text-[10px] font-semibold text-blue-300">
                          Ready
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {lead.tenantId ? (
                        <Link
                          href={`/tenants/${lead.tenantId}`}
                          className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                        >
                          View Tenant
                        </Link>
                      ) : (
                        <button
                          onClick={() => handleConvertToTenant(lead)}
                          className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-primary shadow-md"
                        >
                          Convert
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Approval Modal */}
      {showApprovalModal && selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-tv-text-primary">Approve Lead</h3>
            <p className="mt-2 text-sm text-tv-text-secondary">
              Approve <strong>{selectedLead.firmName}</strong> to proceed with tenant conversion?
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setShowApprovalModal(false)}
                className="flex-1 rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleConvertToTenant(selectedLead)
                  setShowApprovalModal(false)
                }}
                className="flex-1 rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
              >
                Approve & Convert
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

