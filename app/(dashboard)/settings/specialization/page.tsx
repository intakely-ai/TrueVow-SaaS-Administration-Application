'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Specialization {
  id: string
  name: string
  practiceAreaId: string
  practiceAreaName: string
  description?: string
  status: 'active' | 'inactive'
  caseCount: number
}

const MOCK_SPECIALIZATIONS: Specialization[] = [
  {
    id: 'spec-1',
    name: 'Wrongful Death',
    practiceAreaId: 'pa-2',
    practiceAreaName: 'Medical Malpractice',
    description: 'Cases involving death due to medical negligence',
    status: 'active',
    caseCount: 8,
  },
  {
    id: 'spec-2',
    name: 'Workplace Discrimination',
    practiceAreaId: 'pa-3',
    practiceAreaName: 'Employment Law',
    description: 'Discrimination cases in the workplace',
    status: 'active',
    caseCount: 12,
  },
  {
    id: 'spec-3',
    name: 'Divorce & Separation',
    practiceAreaId: 'pa-4',
    practiceAreaName: 'Family Law',
    description: 'Divorce and legal separation cases',
    status: 'active',
    caseCount: 5,
  },
]

export default function SpecializationPage() {
  const [selectedPracticeArea, setSelectedPracticeArea] = useState<string>('all')

  const filteredSpecializations =
    selectedPracticeArea === 'all'
      ? MOCK_SPECIALIZATIONS
      : MOCK_SPECIALIZATIONS.filter((s) => s.practiceAreaId === selectedPracticeArea)

  const totalSpecializations = MOCK_SPECIALIZATIONS.length
  const activeSpecializations = MOCK_SPECIALIZATIONS.filter((s) => s.status === 'active').length
  const totalCases = MOCK_SPECIALIZATIONS.reduce((sum, s) => sum + s.caseCount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/settings" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Settings
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Specializations</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Specializations</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage specializations within practice areas for this law firm.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + Add Specialization
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Specializations</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalSpecializations}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeSpecializations}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Cases</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalCases}</p>
        </div>
      </div>

      {/* Filter by Practice Area */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedPracticeArea('all')}
          className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
            selectedPracticeArea === 'all'
              ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All Practice Areas
        </button>
        {Array.from(new Set(MOCK_SPECIALIZATIONS.map((s) => s.practiceAreaName))).map((paName) => {
          const paId = MOCK_SPECIALIZATIONS.find((s) => s.practiceAreaName === paName)?.practiceAreaId
          return (
            <button
              key={paId}
              onClick={() => setSelectedPracticeArea(paId || 'all')}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedPracticeArea === paId
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {paName}
            </button>
          )
        })}
      </div>

      {/* Specializations Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Specializations</h2>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Filter
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Sort
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-tv-bg-primary/60">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Specialization</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Practice Area</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Description</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Cases</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSpecializations.map((spec, idx) => {
                const statusColor =
                  spec.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                return (
                  <tr
                    key={spec.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{spec.name}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{spec.practiceAreaName}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {spec.description || <span className="text-tv-text-secondary/50">No description</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {spec.status.charAt(0).toUpperCase() + spec.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">{spec.caseCount}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        Edit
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
