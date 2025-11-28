'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils/formatters'

interface AdminUser {
  admin_id: string
  email: string
  first_name: string
  last_name: string
  title?: string
  role: 'super_admin' | 'admin' | 'support' | 'finance' | 'readonly'
  is_active: boolean
  mfa_enabled: boolean
  last_login_at?: string
  created_at: string
}

const ROLE_LABELS: Record<AdminUser['role'], string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  support: 'Support',
  finance: 'Finance',
  readonly: 'Read Only',
}

const ROLE_COLORS: Record<AdminUser['role'], string> = {
  super_admin: 'bg-purple-500/10 text-purple-300',
  admin: 'bg-blue-500/10 text-blue-300',
  support: 'bg-green-500/10 text-green-300',
  finance: 'bg-yellow-500/10 text-yellow-300',
  readonly: 'bg-gray-500/10 text-gray-300',
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    title: '',
    role: 'support' as AdminUser['role'],
    is_active: true,
    mfa_enabled: true,
  })

  useEffect(() => {
    fetchUsers()
  }, [])

  async function fetchUsers() {
    try {
      setLoading(true)
      const response = await fetch('/api/v1/admin/users')
      if (!response.ok) throw new Error('Failed to fetch users')
      const data = await response.json()
      setUsers(data.users || [])
    } catch (error: any) {
      console.error('Error fetching admin users:', error)
    } finally {
      setLoading(false)
    }
  }

  function handleOpenAddModal() {
    setFormData({
      email: '',
      first_name: '',
      last_name: '',
      title: '',
      role: 'support',
      is_active: true,
      mfa_enabled: true,
    })
    setSelectedUser(null)
    setShowAddModal(true)
  }

  function handleOpenEditModal(user: AdminUser) {
    setFormData({
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      title: user.title || '',
      role: user.role,
      is_active: user.is_active,
      mfa_enabled: user.mfa_enabled,
    })
    setSelectedUser(user)
    setShowAddModal(true)
  }

  async function handleSubmit() {
    try {
      const url = selectedUser
        ? `/api/v1/admin/users/${selectedUser.admin_id}`
        : '/api/v1/admin/users'
      const method = selectedUser ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to save user')
      }

      setShowAddModal(false)
      fetchUsers()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  async function handleToggleActive(user: AdminUser) {
    try {
      const response = await fetch(`/api/v1/admin/users/${user.admin_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !user.is_active }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update user')
      }

      fetchUsers()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading admin users...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">System Admin Users</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage TrueVow staff accounts with platform admin access.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
        >
          + Add Admin User
        </button>
      </div>

      {/* Users Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-tv-bg-primary border-b border-tv-border">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Name</th>
              <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Email</th>
              <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Role</th>
              <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">MFA</th>
              <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Last Login</th>
              <th className="px-4 py-3 text-right font-semibold text-tv-text-primary">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-tv-border">
            {users.map((user) => (
              <tr key={user.admin_id} className="hover:bg-tv-bg-primary transition-colors">
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-tv-text-primary">
                      {user.first_name} {user.last_name}
                    </p>
                    {user.title && (
                      <p className="text-tv-text-secondary text-[11px]">{user.title}</p>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-tv-text-secondary">{user.email}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold ${ROLE_COLORS[user.role]}`}
                  >
                    {ROLE_LABELS[user.role]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold ${
                      user.is_active
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : 'bg-tv-bg-primary text-tv-text-secondary'
                    }`}
                  >
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold ${
                      user.mfa_enabled
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                    }`}
                  >
                    {user.mfa_enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </td>
                <td className="px-4 py-3 text-tv-text-secondary">
                  {user.last_login_at
                    ? formatDate(user.last_login_at)
                    : 'Never'}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleToggleActive(user)}
                      className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                    >
                      {user.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleOpenEditModal(user)}
                      className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                    >
                      Edit
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-tv-text-primary mb-4">
              {selectedUser ? 'Edit Admin User' : 'Add Admin User'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-tv-text-primary mb-1 block">
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={!!selectedUser}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none disabled:opacity-50"
                  placeholder="admin@truevow.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-tv-text-primary mb-1 block">
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="John"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-tv-text-primary mb-1 block">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-tv-text-primary mb-1 block">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  placeholder="Support Engineer"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-tv-text-primary mb-1 block">Role *</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as AdminUser['role'] })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="super_admin">Super Admin</option>
                  <option value="admin">Admin</option>
                  <option value="support">Support</option>
                  <option value="finance">Finance</option>
                  <option value="readonly">Read Only</option>
                </select>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                  />
                  <span className="text-xs font-medium text-tv-text-primary">Active</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.mfa_enabled}
                    onChange={(e) => setFormData({ ...formData, mfa_enabled: e.target.checked })}
                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                  />
                  <span className="text-xs font-medium text-tv-text-primary">MFA Enabled</span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
              >
                {selectedUser ? 'Save Changes' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

