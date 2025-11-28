'use client'

import Link from 'next/link'

interface TenantSnapshot {
  id: string
  tenantId: string
  firmName: string
  snapshotType: 'full' | 'settings' | 'compliance' | 'billing'
  version: string
  createdAt: string
  createdBy: string
  description?: string
  size: number
}

const MOCK_SNAPSHOTS: TenantSnapshot[] = [
  {
    id: 'snapshot-1',
    tenantId: 'tenant-1',
    firmName: 'Metro Legal Services',
    snapshotType: 'full',
    version: 'v1.2.3',
    createdAt: '2025-01-15T10:00:00Z',
    createdBy: 'System Auto',
    description: 'Pre-deployment snapshot',
    size: 2450000,
  },
  {
    id: 'snapshot-2',
    tenantId: 'tenant-1',
    firmName: 'Metro Legal Services',
    snapshotType: 'settings',
    version: 'v1.2.2',
    createdAt: '2025-01-10T14:30:00Z',
    createdBy: 'Admin User',
    description: 'Settings backup before integration changes',
    size: 125000,
  },
  {
    id: 'snapshot-3',
    tenantId: 'tenant-2',
    firmName: 'Coastal Law Firm',
    snapshotType: 'compliance',
    version: 'v1.1.0',
    createdAt: '2025-01-12T09:00:00Z',
    createdBy: 'Compliance Audit',
    description: 'Compliance state snapshot for audit',
    size: 89000,
  },
]

export default function TenantSnapshotPage() {
  const totalSnapshots = MOCK_SNAPSHOTS.length
  const totalSize = MOCK_SNAPSHOTS.reduce((sum, s) => sum + s.size, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/tenants" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Tenants
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Snapshots</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Tenant Snapshots</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            View tenant state snapshots, audit trails, and version history for compliance and rollback purposes.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + Create Snapshot
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Snapshots</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalSnapshots}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Size</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {(totalSize / 1024 / 1024).toFixed(2)} MB
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Unique Tenants</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {Array.from(new Set(MOCK_SNAPSHOTS.map((s) => s.tenantId))).length}
          </p>
        </div>
      </div>

      {/* Snapshots Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Snapshots</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Type</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Version</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Description</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Created By</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Created</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Size</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_SNAPSHOTS.map((snapshot, idx) => {
                const typeColor =
                  snapshot.snapshotType === 'full'
                    ? 'bg-blue-500/10 text-blue-300'
                    : snapshot.snapshotType === 'settings'
                    ? 'bg-purple-500/10 text-purple-300'
                    : snapshot.snapshotType === 'compliance'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-tv-accent-primary/10 text-tv-accent-primary'
                return (
                  <tr
                    key={snapshot.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{snapshot.firmName}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${typeColor}`}>
                        {snapshot.snapshotType.charAt(0).toUpperCase() + snapshot.snapshotType.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{snapshot.version}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {snapshot.description || <span className="text-tv-text-secondary/50">No description</span>}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{snapshot.createdBy}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(snapshot.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {(snapshot.size / 1024).toFixed(0)} KB
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          View
                        </button>
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          Restore
                        </button>
                      </div>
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

