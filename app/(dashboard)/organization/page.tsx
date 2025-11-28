'use client'

import { useState } from 'react'

type OrganizationTabId = 'teams' | 'users' | 'roles' | 'permissions' | 'territories'

interface Team {
  id: string
  name: string
  description: string
  memberCount: number
  leadName: string
  territory?: string
  status: 'active' | 'inactive'
}

interface User {
  id: string
  name: string
  email: string
  role: string
  team: string
  status: 'active' | 'inactive' | 'pending'
  lastActive: string
  territory?: string
}

interface Role {
  id: string
  name: string
  description: string
  userCount: number
  permissions: string[]
}

interface Permission {
  id: string
  name: string
  category: string
  description: string
}

interface Territory {
  id: string
  name: string
  region: string
  teamLead: string
  userCount: number
  status: 'active' | 'inactive'
}

const MOCK_TEAMS: Team[] = [
  {
    id: 'team-1',
    name: 'Sales Team',
    description: 'Handles inbound leads, outbound prospecting, and partner relationships',
    memberCount: 5,
    leadName: 'Alex Johnson',
    territory: 'West Coast',
    status: 'active',
  },
  {
    id: 'team-2',
    name: 'Customer Success',
    description: 'Onboarding, support, and retention for law firm tenants',
    memberCount: 3,
    leadName: 'Sarah Chen',
    territory: 'National',
    status: 'active',
  },
  {
    id: 'team-3',
    name: 'Engineering',
    description: 'Platform development, infrastructure, and technical support',
    memberCount: 8,
    leadName: 'Michael Rodriguez',
    territory: 'Global',
    status: 'active',
  },
]

const MOCK_USERS: User[] = [
  {
    id: 'user-1',
    name: 'Alex Johnson',
    email: 'alex@truevow.com',
    role: 'Sales Manager',
    team: 'Sales Team',
    status: 'active',
    lastActive: '2 hours ago',
    territory: 'West Coast',
  },
  {
    id: 'user-2',
    name: 'Sarah Chen',
    email: 'sarah@truevow.com',
    role: 'Customer Success Manager',
    team: 'Customer Success',
    status: 'active',
    lastActive: '1 day ago',
    territory: 'National',
  },
  {
    id: 'user-3',
    name: 'Michael Rodriguez',
    email: 'michael@truevow.com',
    role: 'Engineering Lead',
    team: 'Engineering',
    status: 'active',
    lastActive: '30 minutes ago',
    territory: 'Global',
  },
  {
    id: 'user-4',
    name: 'Emily Watson',
    email: 'emily@truevow.com',
    role: 'Sales Representative',
    team: 'Sales Team',
    status: 'active',
    lastActive: '3 hours ago',
    territory: 'West Coast',
  },
  {
    id: 'user-5',
    name: 'David Kim',
    email: 'david@truevow.com',
    role: 'Support Specialist',
    team: 'Customer Success',
    status: 'pending',
    lastActive: 'Never',
    territory: 'National',
  },
]

const MOCK_ROLES: Role[] = [
  {
    id: 'role-1',
    name: 'Administrator',
    description: 'Full system access, can manage all tenants, users, and settings',
    userCount: 2,
    permissions: [
      'Manage tenants',
      'Manage users',
      'Manage billing',
      'View analytics',
      'Manage settings',
      'Manage integrations',
    ],
  },
  {
    id: 'role-2',
    name: 'Sales Manager',
    description: 'Can manage leads, convert to tenants, view sales analytics',
    userCount: 3,
    permissions: ['Manage leads', 'Convert leads', 'View sales analytics', 'Manage contacts'],
  },
  {
    id: 'role-3',
    name: 'Customer Success',
    description: 'Can view and manage tenant accounts, support tickets, onboarding',
    userCount: 4,
    permissions: ['View tenants', 'Manage support', 'View analytics', 'Manage onboarding'],
  },
  {
    id: 'role-4',
    name: 'Support Specialist',
    description: 'Can view tenant accounts and respond to support tickets',
    userCount: 2,
    permissions: ['View tenants', 'Respond to tickets', 'View basic analytics'],
  },
]

const MOCK_PERMISSIONS: Permission[] = [
  { id: 'perm-1', name: 'Manage Tenants', category: 'Tenants', description: 'Create, edit, and delete tenant accounts' },
  { id: 'perm-2', name: 'Manage Users', category: 'Organization', description: 'Add, edit, and remove system users' },
  { id: 'perm-3', name: 'Manage Billing', category: 'Financials', description: 'View and manage billing, invoices, payments' },
  { id: 'perm-4', name: 'View Analytics', category: 'Analytics', description: 'Access to analytics and reporting' },
  { id: 'perm-5', name: 'Manage Settings', category: 'Settings', description: 'Configure system-wide settings' },
  { id: 'perm-6', name: 'Manage Leads', category: 'Sales', description: 'Create, edit, and manage leads' },
  { id: 'perm-7', name: 'Convert Leads', category: 'Sales', description: 'Convert leads to tenant accounts' },
  { id: 'perm-8', name: 'Manage Support', category: 'Support', description: 'Respond to and manage support tickets' },
]

const MOCK_TERRITORIES: Territory[] = [
  {
    id: 'terr-1',
    name: 'West Coast',
    region: 'California, Oregon, Washington',
    teamLead: 'Alex Johnson',
    userCount: 3,
    status: 'active',
  },
  {
    id: 'terr-2',
    name: 'East Coast',
    region: 'New York, New Jersey, Massachusetts',
    teamLead: 'Sarah Chen',
    userCount: 2,
    status: 'active',
  },
  {
    id: 'terr-3',
    name: 'National',
    region: 'All other states',
    teamLead: 'Michael Rodriguez',
    userCount: 4,
    status: 'active',
  },
]

const ORGANIZATION_TABS: { id: OrganizationTabId; label: string; icon: string }[] = [
  { id: 'teams', label: 'Teams', icon: '👥' },
  { id: 'users', label: 'Users', icon: '👤' },
  { id: 'roles', label: 'Roles', icon: '🎭' },
  { id: 'permissions', label: 'Permissions', icon: '🔐' },
  { id: 'territories', label: 'Territories', icon: '🗺️' },
]

export default function OrganizationPage() {
  const [activeTab, setActiveTab] = useState<OrganizationTabId>('teams')
  const [showAddModal, setShowAddModal] = useState(false)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Organization</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage teams, users, roles, permissions, and territory assignments for TrueVow staff.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Add {activeTab === 'teams' ? 'Team' : activeTab === 'users' ? 'User' : activeTab === 'roles' ? 'Role' : 'Item'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-tv-border pb-2">
        {ORGANIZATION_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Teams Tab */}
      {activeTab === 'teams' && (
        <div className="space-y-4">
          {MOCK_TEAMS.map((team) => (
            <div
              key={team.id}
              className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-tv-text-primary">{team.name}</h3>
                    <span
                      className={`inline-flex rounded-pill px-2.5 py-[3px] text-[11px] font-semibold ${
                        team.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-300'
                          : 'bg-tv-bg-primary text-tv-text-secondary'
                      }`}
                    >
                      {team.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-tv-text-secondary">{team.description}</p>
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <p className="text-xs text-tv-text-secondary">Members</p>
                      <p className="mt-1 text-lg font-semibold text-tv-text-primary">{team.memberCount}</p>
                    </div>
                    <div>
                      <p className="text-xs text-tv-text-secondary">Team Lead</p>
                      <p className="mt-1 text-sm font-medium text-tv-text-primary">{team.leadName}</p>
                    </div>
                    {team.territory && (
                      <div>
                        <p className="text-xs text-tv-text-secondary">Territory</p>
                        <p className="mt-1 text-sm font-medium text-tv-text-primary">{team.territory}</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="ml-4 flex gap-2">
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    Edit
                  </button>
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    View Members
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-tv-bg-primary/60">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">User</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Email</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Role</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Team</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Territory</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Last Active</th>
                  <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_USERS.map((user, idx) => (
                  <tr
                    key={user.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-tv-accent-primary/10 text-sm font-medium text-tv-accent-primary">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-tv-text-primary">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{user.email}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-pill bg-tv-accent-primary/10 px-2 py-[2px] text-[10px] font-medium text-tv-accent-primary">
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{user.team}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{user.territory || '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${
                          user.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : user.status === 'pending'
                            ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                            : 'bg-tv-bg-primary text-tv-text-secondary'
                        }`}
                      >
                        {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">{user.lastActive}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Roles Tab */}
      {activeTab === 'roles' && (
        <div className="space-y-4">
          {MOCK_ROLES.map((role) => (
            <div
              key={role.id}
              className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-tv-text-primary">{role.name}</h3>
                    <span className="inline-flex rounded-pill bg-tv-accent-primary/10 px-2.5 py-[3px] text-[11px] font-semibold text-tv-accent-primary">
                      {role.userCount} {role.userCount === 1 ? 'user' : 'users'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-tv-text-secondary">{role.description}</p>
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-tv-text-secondary">Permissions:</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {role.permissions.map((perm) => (
                        <span
                          key={perm}
                          className="inline-flex rounded-pill bg-tv-bg-primary px-2 py-[2px] text-[10px] font-medium text-tv-text-secondary"
                        >
                          {perm}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="ml-4 flex gap-2">
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Permissions Tab */}
      {activeTab === 'permissions' && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-tv-text-primary">System Permissions</h3>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Manage granular permissions that can be assigned to roles.
            </p>
          </div>
          <div className="space-y-3">
            {Object.entries(
              MOCK_PERMISSIONS.reduce((acc, perm) => {
                if (!acc[perm.category]) acc[perm.category] = []
                acc[perm.category].push(perm)
                return acc
              }, {} as Record<string, Permission[]>),
            ).map(([category, perms]) => (
              <div key={category} className="rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                <h4 className="text-xs font-semibold text-tv-text-primary">{category}</h4>
                <div className="mt-3 space-y-2">
                  {perms.map((perm) => (
                    <div key={perm.id} className="flex items-center justify-between text-xs">
                      <div>
                        <p className="font-medium text-tv-text-primary">{perm.name}</p>
                        <p className="text-[11px] text-tv-text-secondary">{perm.description}</p>
                      </div>
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Territories Tab */}
      {activeTab === 'territories' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MOCK_TERRITORIES.map((territory) => (
            <div
              key={territory.id}
              className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-tv-text-primary">{territory.name}</h3>
                <span
                  className={`inline-flex rounded-pill px-2.5 py-[3px] text-[11px] font-semibold ${
                    territory.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'bg-tv-bg-primary text-tv-text-secondary'
                  }`}
                >
                  {territory.status === 'active' ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="mt-2 text-sm text-tv-text-secondary">{territory.region}</p>
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-tv-text-secondary">Team Lead:</span>
                  <span className="font-medium text-tv-text-primary">{territory.teamLead}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-tv-text-secondary">Users:</span>
                  <span className="font-medium text-tv-text-primary">{territory.userCount}</span>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button className="flex-1 rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                  Edit
                </button>
                <button className="flex-1 rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                  View Users
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

