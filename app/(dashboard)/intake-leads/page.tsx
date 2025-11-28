'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

interface IntakeLead {
  lead_id: string
  tenant_id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  practice_area_code: string
  status: string
  lead_score: number
  lead_grade: string
  estimated_case_value: string
  is_qualified: boolean
  qualified_at: string | null
  created_at: string
  session_id: string | null
  twilio_call_sid: string | null
  answers?: Array<{
    question_key: string
    response_value: string
    response_type: string
    captured_at: string
  }>
  transcription?: string
  recording_url?: string
}

export default function IntakeLeadsPage() {
  const searchParams = useSearchParams()
  const tenantId = searchParams.get('tenant_id') || ''

  const [leads, setLeads] = useState<IntakeLead[]>([])
  const [selectedLead, setSelectedLead] = useState<IntakeLead | null>(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    status: '',
    practice_area: '',
    search: '',
    min_score: ''
  })
  const [pagination, setPagination] = useState({
    limit: 50,
    offset: 0,
    total: 0
  })

  useEffect(() => {
    if (tenantId) {
      fetchLeads()
    }
  }, [tenantId, filters, pagination.offset])

  const fetchLeads = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        tenant_id: tenantId,
        limit: pagination.limit.toString(),
        offset: pagination.offset.toString()
      })

      if (filters.status) params.append('stage', filters.status)
      if (filters.practice_area) params.append('source', filters.practice_area)
      if (filters.search) params.append('search', filters.search)
      if (filters.min_score) params.append('min_score', filters.min_score)

      const response = await fetch(`/api/v1/leads?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch leads')

      const data = await response.json()
      setLeads(data.leads || [])
      setPagination(prev => ({ ...prev, total: data.total || 0 }))
    } catch (error) {
      console.error('Error fetching leads:', error)
      setLeads([])
    } finally {
      setLoading(false)
    }
  }

  const fetchLeadDetail = async (leadId: string) => {
    try {
      const response = await fetch(`/api/v1/leads/${leadId}?tenant_id=${tenantId}`)
      if (!response.ok) throw new Error('Failed to fetch lead details')

      const data = await response.json()
      setSelectedLead(data.lead)
    } catch (error) {
      console.error('Error fetching lead details:', error)
    }
  }

  const getGradeColor = (grade: string) => {
    switch (grade?.toUpperCase()) {
      case 'A':
        return 'text-emerald-300 bg-emerald-500/20'
      case 'B':
        return 'text-tv-accent-primary bg-tv-accent-primary/20'
      case 'C':
        return 'text-tv-accent-warning bg-tv-accent-warning/20'
      case 'D':
        return 'text-orange-300 bg-orange-500/20'
      case 'F':
        return 'text-red-300 bg-red-500/20'
      default:
        return 'text-tv-text-secondary bg-tv-bg-primary'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'new':
        return 'bg-blue-500/20 text-blue-300'
      case 'qualified':
        return 'bg-emerald-500/20 text-emerald-300'
      case 'contacted':
        return 'bg-tv-accent-primary/20 text-tv-accent-primary'
      case 'booked':
        return 'bg-purple-500/20 text-purple-300'
      case 'converted':
        return 'bg-emerald-500/20 text-emerald-300'
      default:
        return 'bg-tv-bg-primary text-tv-text-secondary'
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/analytics" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Analytics
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Intake Leads</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Intake Leads</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            View and manage all leads from intake calls and forms.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchLeads}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Refresh
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            Export
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Leads</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{pagination.total}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Qualified</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {leads.filter(l => l.is_qualified).length}
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Avg Score</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {leads.length > 0 
              ? Math.round(leads.reduce((sum, l) => sum + (l.lead_score || 0), 0) / leads.length)
              : 0}
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Grade A Leads</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {leads.filter(l => l.lead_grade?.toUpperCase() === 'A').length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="text-xs font-medium text-tv-text-secondary mb-1 block">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="new">New</option>
              <option value="qualified">Qualified</option>
              <option value="contacted">Contacted</option>
              <option value="booked">Booked</option>
              <option value="converted">Converted</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-tv-text-secondary mb-1 block">Practice Area</label>
            <select
              value={filters.practice_area}
              onChange={(e) => setFilters({ ...filters, practice_area: e.target.value })}
              className="w-full rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:outline-none"
            >
              <option value="">All Practice Areas</option>
              <option value="car_accident">Car Accident</option>
              <option value="slip_fall">Slip & Fall</option>
              <option value="workplace_injury">Workplace Injury</option>
              <option value="dog_bite">Dog Bite</option>
              <option value="product_liability">Product Liability</option>
              <option value="medical_malpractice">Medical Malpractice</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-tv-text-secondary mb-1 block">Min Score</label>
            <input
              type="number"
              min="0"
              max="100"
              value={filters.min_score}
              onChange={(e) => setFilters({ ...filters, min_score: e.target.value })}
              placeholder="0"
              className="w-full rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-tv-text-secondary mb-1 block">Search</label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Name, email, phone..."
              className="w-full rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Leads Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <p className="text-sm text-tv-text-secondary">Loading leads...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="flex items-center justify-center p-8">
            <p className="text-sm text-tv-text-secondary">No leads found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-tv-bg-primary/60">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Contact</th>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Practice Area</th>
                    <th className="px-4 py-3 text-center font-semibold text-tv-text-secondary">Score</th>
                    <th className="px-4 py-3 text-center font-semibold text-tv-text-secondary">Grade</th>
                    <th className="px-4 py-3 text-center font-semibold text-tv-text-secondary">Status</th>
                    <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Est. Value</th>
                    <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Created</th>
                    <th className="px-4 py-3 text-center font-semibold text-tv-text-secondary">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead, idx) => (
                    <tr
                      key={lead.lead_id}
                      className={`border-t border-tv-border ${
                        idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                      } hover:bg-tv-bg-secondary cursor-pointer`}
                      onClick={() => fetchLeadDetail(lead.lead_id)}
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-tv-text-primary">
                          {lead.first_name} {lead.last_name}
                        </div>
                        {lead.is_qualified && (
                          <span className="text-[10px] text-emerald-300">✓ Qualified</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-tv-text-secondary">{lead.email || 'N/A'}</div>
                        <div className="text-[10px] text-tv-text-secondary">{lead.phone || 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3 text-tv-text-secondary">
                        {lead.practice_area_code?.replace('_', ' ') || 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-medium text-tv-text-primary">{lead.lead_score || 0}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${getGradeColor(lead.lead_grade)}`}>
                          {lead.lead_grade || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusColor(lead.status)}`}>
                          {lead.status || 'new'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                        {lead.estimated_case_value || 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-tv-text-secondary">
                        {formatDate(lead.created_at)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            fetchLeadDetail(lead.lead_id)
                          }}
                          className="rounded-pill border border-tv-border bg-tv-bg-primary px-2 py-1 text-[10px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.total > pagination.limit && (
              <div className="flex items-center justify-between border-t border-tv-border px-4 py-3">
                <div className="text-xs text-tv-text-secondary">
                  Showing {pagination.offset + 1} to {Math.min(pagination.offset + pagination.limit, pagination.total)} of {pagination.total} leads
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, offset: Math.max(0, prev.offset - prev.limit) }))}
                    disabled={pagination.offset === 0}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, offset: prev.offset + prev.limit }))}
                    disabled={pagination.offset + pagination.limit >= pagination.total}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Lead Detail Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-4xl rounded-lg border border-tv-border bg-tv-bg-secondary shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 flex items-center justify-between border-b border-tv-border bg-tv-bg-primary px-6 py-4">
              <h2 className="text-lg font-semibold text-tv-text-primary">
                Lead Details: {selectedLead.first_name} {selectedLead.last_name}
              </h2>
              <button
                onClick={() => setSelectedLead(null)}
                className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
              >
                Close
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Contact Info */}
              <div>
                <h3 className="text-sm font-semibold text-tv-text-primary mb-3">Contact Information</h3>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-tv-text-secondary">Email:</span>
                    <div className="font-medium text-tv-text-primary">{selectedLead.email || 'N/A'}</div>
                  </div>
                  <div>
                    <span className="text-tv-text-secondary">Phone:</span>
                    <div className="font-medium text-tv-text-primary">{selectedLead.phone || 'N/A'}</div>
                  </div>
                  <div>
                    <span className="text-tv-text-secondary">Practice Area:</span>
                    <div className="font-medium text-tv-text-primary">{selectedLead.practice_area_code?.replace('_', ' ') || 'N/A'}</div>
                  </div>
                  <div>
                    <span className="text-tv-text-secondary">Status:</span>
                    <div>
                      <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusColor(selectedLead.status)}`}>
                        {selectedLead.status || 'new'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lead Scoring */}
              <div>
                <h3 className="text-sm font-semibold text-tv-text-primary mb-3">Lead Scoring</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-3">
                    <div className="text-xs text-tv-text-secondary">Score</div>
                    <div className="text-xl font-semibold text-tv-text-primary mt-1">{selectedLead.lead_score || 0}</div>
                  </div>
                  <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-3">
                    <div className="text-xs text-tv-text-secondary">Grade</div>
                    <div className="mt-1">
                      <span className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-sm font-semibold ${getGradeColor(selectedLead.lead_grade)}`}>
                        {selectedLead.lead_grade || 'N/A'}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-3">
                    <div className="text-xs text-tv-text-secondary">Est. Case Value</div>
                    <div className="text-xl font-semibold text-tv-text-primary mt-1">{selectedLead.estimated_case_value || 'N/A'}</div>
                  </div>
                </div>
              </div>

              {/* Intake Answers */}
              {selectedLead.answers && selectedLead.answers.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-tv-text-primary mb-3">Intake Responses</h3>
                  <div className="space-y-2">
                    {selectedLead.answers.map((answer, idx) => (
                      <div key={idx} className="rounded-lg border border-tv-border bg-tv-bg-primary p-3">
                        <div className="text-xs font-medium text-tv-text-secondary">{answer.question_key?.replace(/_/g, ' ')}</div>
                        <div className="text-sm text-tv-text-primary mt-1">{answer.response_value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Transcription */}
              {selectedLead.transcription && (
                <div>
                  <h3 className="text-sm font-semibold text-tv-text-primary mb-3">Call Transcription</h3>
                  <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                    <p className="text-sm text-tv-text-primary whitespace-pre-wrap">{selectedLead.transcription}</p>
                  </div>
                </div>
              )}

              {/* Recording */}
              {selectedLead.recording_url && (
                <div>
                  <h3 className="text-sm font-semibold text-tv-text-primary mb-3">Call Recording</h3>
                  <audio controls className="w-full">
                    <source src={selectedLead.recording_url} type="audio/mpeg" />
                    Your browser does not support the audio element.
                  </audio>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

