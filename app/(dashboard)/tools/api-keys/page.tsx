'use client'

import { useState } from 'react'
import Link from 'next/link'

interface APIKey {
  id: string
  name: string
  keyPrefix: string
  lastUsed?: string
  createdAt: string
  expiresAt?: string
  status: 'active' | 'revoked' | 'expired'
  permissions: string[]
}

const MOCK_API_KEYS: APIKey[] = [
  {
    id: 'key-1',
    name: 'Production API Key',
    keyPrefix: 'tv_live_',
    lastUsed: '2025-01-19T10:30:00Z',
    createdAt: '2024-06-15T09:00:00Z',
    status: 'active',
    permissions: ['read:tenants', 'write:usage', 'read:analytics'],
  },
  {
    id: 'key-2',
    name: 'Development Key',
    keyPrefix: 'tv_test_',
    createdAt: '2024-12-01T14:00:00Z',
    expiresAt: '2025-06-01T14:00:00Z',
    status: 'active',
    permissions: ['read:tenants', 'read:analytics'],
  },
]

export default function APIKeysPage() {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showKeyModal, setShowKeyModal] = useState(false)
  const [newKey, setNewKey] = useState<string>('')

  const activeKeys = MOCK_API_KEYS.filter((k) => k.status === 'active').length

  function handleCreateKey() {
    // Generate mock key
    const mockKey = 'tv_live_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
    setNewKey(mockKey)
    setShowKeyModal(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/settings" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Settings
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <Link href="/settings?tab=integrations" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Integrations
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">API Keys</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">API Keys</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage API keys for programmatic access to TrueVow services. Rotate keys regularly for security.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
          <button
            onClick={handleCreateKey}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Generate API Key
          </button>
        </div>
      </div>

      {/* Security Warning */}
      <div className="rounded-lg border border-tv-accent-warning/30 bg-tv-accent-warning/10 p-4">
        <div className="flex items-start gap-3">
          <span className="text-lg">🔐</span>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-tv-text-primary">API Key Security</h3>
            <p className="mt-1 text-xs text-tv-text-secondary">
              API keys provide full access to tenant data. Store them securely, never commit to version control, and
              rotate regularly. Revoke immediately if compromised.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active Keys</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeKeys}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Keys</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_API_KEYS.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Revoked</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {MOCK_API_KEYS.filter((k) => k.status === 'revoked').length}
          </p>
        </div>
      </div>

      {/* API Keys Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">API Keys</h2>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Filter
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-tv-bg-primary/60">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Name</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Key Prefix</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Permissions</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Last Used</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Created</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Expires</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_API_KEYS.map((key, idx) => {
                const statusColor =
                  key.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : key.status === 'expired'
                    ? 'bg-tv-bg-primary text-tv-text-secondary'
                    : 'bg-red-500/10 text-red-300'
                return (
                  <tr
                    key={key.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{key.name}</td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-tv-bg-secondary px-2 py-1 text-[10px] text-tv-text-primary">
                        {key.keyPrefix}••••••••••••••••
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {key.status.charAt(0).toUpperCase() + key.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      <div className="flex flex-wrap gap-1">
                        {key.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="rounded bg-tv-bg-primary px-1.5 py-0.5 text-[10px] text-tv-text-secondary"
                          >
                            {perm}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {key.lastUsed ? new Date(key.lastUsed).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(key.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {key.expiresAt ? new Date(key.expiresAt).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          Rotate
                        </button>
                        <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          Revoke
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

      {/* New Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-tv-text-primary">API Key Created</h3>
            <p className="mt-2 text-sm text-tv-text-secondary">
              Your new API key has been generated. Copy it now - you won't be able to see it again!
            </p>
            <div className="mt-4 rounded-lg border border-tv-border bg-tv-bg-primary p-3">
              <code className="break-all text-xs text-tv-text-primary">{newKey}</code>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(newKey)
                }}
                className="flex-1 rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                Copy Key
              </button>
              <button
                onClick={() => setShowKeyModal(false)}
                className="flex-1 rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

