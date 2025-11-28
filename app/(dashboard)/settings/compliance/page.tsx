'use client'

import { useState, useEffect } from 'react'

interface ComplianceItem {
  id: string
  name: string
  description: string
  status: 'compliant' | 'non_compliant' | 'pending'
  last_checked: string
  requirements?: string[]
}

export default function ComplianceSettingsPage() {
  const [complianceItems, setComplianceItems] = useState<ComplianceItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCompliance()
  }, [])

  async function fetchCompliance() {
    try {
      setLoading(true)
      // TODO: Replace with actual API call
      // Mock data for now
      setComplianceItems([
        {
          id: 'gdpr',
          name: 'GDPR Compliance',
          description: 'General Data Protection Regulation compliance',
          status: 'compliant',
          last_checked: '2025-01-19T10:00:00Z',
          requirements: [
            'Data encryption at rest',
            'Data encryption in transit',
            'Right to deletion',
            'Data portability',
          ],
        },
        {
          id: 'hipaa',
          name: 'HIPAA Compliance',
          description: 'Health Insurance Portability and Accountability Act',
          status: 'compliant',
          last_checked: '2025-01-19T10:00:00Z',
          requirements: [
            'PHI encryption',
            'Access controls',
            'Audit logging',
            'Business Associate Agreements',
          ],
        },
        {
          id: 'ccpa',
          name: 'CCPA Compliance',
          description: 'California Consumer Privacy Act',
          status: 'compliant',
          last_checked: '2025-01-19T10:00:00Z',
          requirements: [
            'Consumer data rights',
            'Opt-out mechanisms',
            'Data disclosure',
            'Non-discrimination',
          ],
        },
        {
          id: 'soc2',
          name: 'SOC 2 Type II',
          description: 'Service Organization Control 2 certification',
          status: 'pending',
          last_checked: '2025-01-15T10:00:00Z',
          requirements: [
            'Security controls',
            'Availability controls',
            'Processing integrity',
            'Confidentiality',
            'Privacy',
          ],
        },
      ])
    } catch (error: any) {
      console.error('Error fetching compliance:', error)
      setComplianceItems([])
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'compliant':
        return 'bg-emerald-500/10 text-emerald-300'
      case 'non_compliant':
        return 'bg-tv-accent-danger/10 text-tv-accent-danger'
      default:
        return 'bg-tv-accent-warning/10 text-tv-accent-warning'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading compliance status...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Compliance & Certifications</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Monitor compliance status and certification requirements.
        </p>
      </div>

      {/* Compliance Overview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="text-xs font-medium text-tv-text-secondary">Compliant</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-300">
            {complianceItems.filter((i) => i.status === 'compliant').length}
          </div>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="text-xs font-medium text-tv-text-secondary">Pending</div>
          <div className="mt-1 text-2xl font-semibold text-tv-accent-warning">
            {complianceItems.filter((i) => i.status === 'pending').length}
          </div>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="text-xs font-medium text-tv-text-secondary">Non-Compliant</div>
          <div className="mt-1 text-2xl font-semibold text-tv-accent-danger">
            {complianceItems.filter((i) => i.status === 'non_compliant').length}
          </div>
        </div>
      </div>

      {/* Compliance Items */}
      <div className="space-y-3">
        {complianceItems.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-tv-text-primary">{item.name}</h3>
                  <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${getStatusColor(item.status)}`}>
                    {item.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <p className="mt-1 text-sm text-tv-text-secondary">{item.description}</p>
                {item.requirements && (
                  <div className="mt-4">
                    <div className="text-xs font-medium text-tv-text-secondary mb-2">Requirements:</div>
                    <ul className="space-y-1">
                      {item.requirements.map((req, idx) => (
                        <li key={idx} className="flex items-center gap-2 text-xs text-tv-text-secondary">
                          <span className="text-emerald-300">✓</span>
                          {req}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-4 text-xs text-tv-text-secondary">
                  Last checked: {new Date(item.last_checked).toLocaleString()}
                </div>
              </div>
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                View Details
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}


