'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Branch {
  id: string
  name: string
  address: string
  city: string
  state: string
  zipCode: string
  phone?: string
  email?: string
  managerName?: string
  staffCount: number
  status: 'active' | 'inactive'
  createdAt: string
}

const MOCK_BRANCHES: Branch[] = [
  {
    id: 'branch-1',
    name: 'Main Office',
    address: '123 Main Street',
    city: 'Los Angeles',
    state: 'CA',
    zipCode: '90001',
    phone: '(555) 123-4567',
    email: 'main@firm.com',
    managerName: 'Sarah Johnson',
    staffCount: 15,
    status: 'active',
    createdAt: '2020-01-15',
  },
  {
    id: 'branch-2',
    name: 'San Francisco Branch',
    address: '456 Market Street',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94102',
    phone: '(555) 234-5678',
    email: 'sf@firm.com',
    managerName: 'Michael Chen',
    staffCount: 8,
    status: 'active',
    createdAt: '2022-06-20',
  },
]

export default function BranchesPage() {
  const [showAddModal, setShowAddModal] = useState(false)

  const activeBranches = MOCK_BRANCHES.filter((b) => b.status === 'active').length
  const totalStaff = MOCK_BRANCHES.reduce((sum, b) => sum + b.staffCount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/settings" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Settings
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Branches</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Branches</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage multiple branch locations for this law firm.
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
            + Add Branch
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Branches</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_BRANCHES.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active Branches</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeBranches}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Staff</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalStaff}</p>
        </div>
      </div>

      {/* Branches Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MOCK_BRANCHES.map((branch) => {
          const statusColor =
            branch.status === 'active'
              ? 'bg-emerald-500/10 text-emerald-300'
              : 'bg-tv-bg-primary text-tv-text-secondary'
          return (
            <div
              key={branch.id}
              className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-tv-text-primary">{branch.name}</h3>
                    <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                      {branch.status.charAt(0).toUpperCase() + branch.status.slice(1)}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-tv-text-secondary">
                    <p>{branch.address}</p>
                    <p>
                      {branch.city}, {branch.state} {branch.zipCode}
                    </p>
                    {branch.phone && <p>Phone: {branch.phone}</p>}
                    {branch.email && <p>Email: {branch.email}</p>}
                    {branch.managerName && <p className="mt-2 font-medium text-tv-text-primary">Manager: {branch.managerName}</p>}
                    <p className="mt-2">Staff: {branch.staffCount} members</p>
                  </div>
                </div>
                <div className="ml-4 flex flex-col gap-2">
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    Edit
                  </button>
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    View Staff
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
