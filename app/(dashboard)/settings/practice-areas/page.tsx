'use client'

import { useState } from 'react'
import Link from 'next/link'

interface PracticeArea {
  id: string
  name: string
  parentId?: string
  level: number
  specializationCount: number
  activeCases: number
  status: 'active' | 'inactive'
}

const MOCK_PRACTICE_AREAS: PracticeArea[] = [
  {
    id: 'pa-1',
    name: 'Personal Injury',
    level: 1,
    specializationCount: 5,
    activeCases: 24,
    status: 'active',
  },
  {
    id: 'pa-2',
    name: 'Medical Malpractice',
    parentId: 'pa-1',
    level: 2,
    specializationCount: 3,
    activeCases: 12,
    status: 'active',
  },
  {
    id: 'pa-3',
    name: 'Employment Law',
    level: 1,
    specializationCount: 4,
    activeCases: 18,
    status: 'active',
  },
  {
    id: 'pa-4',
    name: 'Family Law',
    level: 1,
    specializationCount: 2,
    activeCases: 8,
    status: 'active',
  },
]

export default function PracticeAreasPage() {
  const [showAddModal, setShowAddModal] = useState(false)

  const topLevelAreas = MOCK_PRACTICE_AREAS.filter((pa) => pa.level === 1)
  const totalSpecializations = MOCK_PRACTICE_AREAS.reduce((sum, pa) => sum + pa.specializationCount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/settings" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Settings
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Practice Areas</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Practice Areas</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage practice area hierarchy and specializations for this law firm.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Add Practice Area
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Practice Areas</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_PRACTICE_AREAS.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Top-Level Areas</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{topLevelAreas.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Specializations</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalSpecializations}</p>
        </div>
      </div>

      {/* Practice Areas Tree */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Practice Area Hierarchy</h2>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Expand All
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Collapse All
            </button>
          </div>
        </div>
        <div className="space-y-2">
          {MOCK_PRACTICE_AREAS.map((area) => {
            const isTopLevel = area.level === 1
            const children = MOCK_PRACTICE_AREAS.filter((pa) => pa.parentId === area.id)
            const statusColor =
              area.status === 'active'
                ? 'bg-emerald-500/10 text-emerald-300'
                : 'bg-tv-bg-primary text-tv-text-secondary'
            return (
              <div
                key={area.id}
                className={`rounded-lg border border-tv-border bg-tv-bg-primary p-4 ${
                  isTopLevel ? '' : 'ml-8'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {isTopLevel && <span className="text-lg">📁</span>}
                    {!isTopLevel && <span className="text-sm">📄</span>}
                    <div>
                      <h3 className="font-semibold text-tv-text-primary">{area.name}</h3>
                      <p className="text-[11px] text-tv-text-secondary">
                        {area.specializationCount} specializations • {area.activeCases} active cases
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                      {area.status.charAt(0).toUpperCase() + area.status.slice(1)}
                    </span>
                    <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
