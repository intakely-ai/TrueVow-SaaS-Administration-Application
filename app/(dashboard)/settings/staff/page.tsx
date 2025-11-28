'use client'

import { useState } from 'react'
import Link from 'next/link'

interface StaffMember {
  id: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  role: 'attorney' | 'partner' | 'paralegal' | 'admin' | 'staff'
  status: 'active' | 'inactive'
  assignedCalendar?: string
  practiceAreas?: string[]
  createdAt: string
}

const MOCK_STAFF: StaffMember[] = [
  {
    id: 'staff-1',
    firstName: 'Sarah',
    lastName: 'Johnson',
    email: 'sarah@firm.com',
    phone: '(555) 123-4567',
    role: 'partner',
    status: 'active',
    assignedCalendar: 'sarah-johnson-cal',
    practiceAreas: ['Personal Injury', 'Medical Malpractice'],
    createdAt: '2024-01-15',
  },
  {
    id: 'staff-2',
    firstName: 'Michael',
    lastName: 'Chen',
    email: 'michael@firm.com',
    phone: '(555) 234-5678',
    role: 'attorney',
    status: 'active',
    assignedCalendar: 'michael-chen-cal',
    practiceAreas: ['Employment Law'],
    createdAt: '2024-03-20',
  },
  {
    id: 'staff-3',
    firstName: 'Emily',
    lastName: 'Rodriguez',
    email: 'emily@firm.com',
    role: 'paralegal',
    status: 'active',
    practiceAreas: [],
    createdAt: '2024-06-10',
  },
]

export default function LawFirmStaffPage() {
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedRole, setSelectedRole] = useState<string>('all')

  const filteredStaff =
    selectedRole === 'all'
      ? MOCK_STAFF
      : MOCK_STAFF.filter((s) => s.role === selectedRole)

  const activeStaff = MOCK_STAFF.filter((s) => s.status === 'active').length
  const attorneys = MOCK_STAFF.filter((s) => s.role === 'attorney' || s.role === 'partner').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/settings" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Settings
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Law Firm Staff</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Law Firm Staff</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage attorneys, partners, paralegals, and administrative staff for this tenant.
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
            + Add Staff Member
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Staff</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_STAFF.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active Staff</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeStaff}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Attorneys</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{attorneys}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All' },
          { id: 'partner', label: 'Partners' },
          { id: 'attorney', label: 'Attorneys' },
          { id: 'paralegal', label: 'Paralegals' },
          { id: 'admin', label: 'Admin' },
          { id: 'staff', label: 'Staff' },
        ].map((filter) => (
          <button
            key={filter.id}
            onClick={() => setSelectedRole(filter.id)}
            className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedRole === filter.id
                ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Staff Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Staff Members</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Name</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Email</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Phone</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Role</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Practice Areas</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.map((member, idx) => {
                const roleColor =
                  member.role === 'partner'
                    ? 'bg-purple-500/10 text-purple-300'
                    : member.role === 'attorney'
                    ? 'bg-blue-500/10 text-blue-300'
                    : member.role === 'paralegal'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const statusColor =
                  member.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                return (
                  <tr
                    key={member.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">
                      {member.firstName} {member.lastName}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{member.email}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{member.phone || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${roleColor}`}>
                        {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {member.status.charAt(0).toUpperCase() + member.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {member.practiceAreas && member.practiceAreas.length > 0
                        ? member.practiceAreas.join(', ')
                        : '-'}
                    </td>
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
