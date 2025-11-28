'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface QualificationCriteria {
  criteria_id: string
  criteria_name: string
  minimum_score: number
  is_active: boolean
}

interface Qualification {
  qualification_id: string
  lead_id: string
  criteria_id: string
  qualification_score: number
  is_qualified: boolean
  qualification_date: string
  leads?: {
    firm_name: string
    contact_name: string
  }
  sales_qualification_criteria?: {
    criteria_name: string
  }
}

export default function QualificationPage() {
  const [criteria, setCriteria] = useState<QualificationCriteria[]>([])
  const [qualifications, setQualifications] = useState<Qualification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      const [criteriaResponse, qualsResponse] = await Promise.all([
        fetch('/api/v1/sales/qualification/criteria?is_active=true'),
        fetch('/api/v1/sales/qualification') // This endpoint may need to be created
      ])

      const criteriaData = await criteriaResponse.json()
      setCriteria(criteriaData.criteria || [])

      // Qualifications endpoint may need to be created
      try {
        const qualsData = await qualsResponse.json()
        setQualifications(qualsData.qualifications || [])
      } catch {
        // Endpoint may not exist yet
        setQualifications([])
      }
    } catch (error) {
      console.error('Error fetching qualification data:', error)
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

  const qualified = qualifications.filter(q => q.is_qualified).length
  const unqualified = qualifications.filter(q => !q.is_qualified).length

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Lead Qualification
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Assess and track lead qualification using BANT, MEDDIC, or custom frameworks
          </p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Assess Lead
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Qualified
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
            {qualified}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Unqualified
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {unqualified}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total Assessed
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {qualifications.length}
          </div>
        </div>
      </div>

      {/* Qualification Frameworks */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="border-b border-tv-border px-6 py-4">
          <h2 className="text-lg font-semibold text-tv-text-primary">Qualification Frameworks</h2>
          <p className="mt-1 text-xs text-tv-text-secondary">
            Available qualification criteria (BANT, MEDDIC, custom)
          </p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {criteria.map((criterion) => (
              <div
                key={criterion.criteria_id}
                className="rounded-lg border border-tv-border bg-tv-bg-primary p-4"
              >
                <h3 className="font-semibold text-tv-text-primary">{criterion.criteria_name}</h3>
                <p className="text-xs text-tv-text-secondary mt-1">
                  Minimum Score: {criterion.minimum_score}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Qualifications */}
      {qualifications.length > 0 && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
          <div className="border-b border-tv-border px-6 py-4">
            <h2 className="text-lg font-semibold text-tv-text-primary">Recent Qualifications</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-t border-tv-border text-sm">
              <thead className="bg-tv-bg-secondary">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Lead
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Framework
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {qualifications.slice(0, 10).map((qual, idx) => (
                  <tr
                    key={qual.qualification_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {qual.leads?.firm_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {qual.sales_qualification_criteria?.criteria_name || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {qual.qualification_score.toFixed(1)}/100
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span
                        className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                          qual.is_qualified
                            ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                            : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                        }`}
                      >
                        {qual.is_qualified ? 'Qualified' : 'Unqualified'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {formatDate(qual.qualification_date)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

