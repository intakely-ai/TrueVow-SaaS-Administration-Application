'use client'

import { useMemo, useState } from 'react'

type CompanyStatus = 'active' | 'inactive' | 'pending_setup'

interface TenantCompany {
  id: string
  tenantId: string
  name: string
  slug: string
  status: CompanyStatus
  createdAt: string
  updatedAt: string
  calendarId?: string
  timezone: string
  addressLine1?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
  assignedAttorneyIds: string[]
  tcpaConsentCollected: boolean
  intakeFormsDeployed: boolean
  calendarConnected: boolean
  isActive: boolean
}

interface TenantCalendar {
  id: string
  name: string
}

interface TenantUser {
  id: string
  name: string
  role: 'owner' | 'admin' | 'attorney' | 'paralegal' | 'staff'
}

const MOCK_TENANT_CALENDARS: TenantCalendar[] = [
  { id: 'cal-oakwood-main', name: 'Oakwood – Main Intake' },
  { id: 'cal-oakwood-satellite', name: 'Oakwood – Satellite Office' },
  { id: 'cal-harbor-intake', name: 'Harbor Legal – Intake' },
]

const MOCK_TENANT_USERS: TenantUser[] = [
  { id: 'user-1', name: 'Alex Morgan', role: 'owner' },
  { id: 'user-2', name: 'Jordan Blake', role: 'attorney' },
  { id: 'user-3', name: 'Taylor Reed', role: 'attorney' },
  { id: 'user-4', name: 'Casey Lee', role: 'paralegal' },
]

const MOCK_TENANT_COMPANIES: TenantCompany[] = [
  {
    id: 'comp-1',
    tenantId: 'oakwood-law',
    name: 'Oakwood Law – Downtown',
    slug: 'oakwood-downtown',
    status: 'active',
    createdAt: '2025-09-01T10:00:00Z',
    updatedAt: '2025-11-15T09:30:00Z',
    calendarId: 'cal-oakwood-main',
    timezone: 'America/Los_Angeles',
    addressLine1: '1234 Elm Street, Suite 500',
    city: 'Los Angeles',
    state: 'CA',
    postalCode: '90001',
    country: 'US',
    assignedAttorneyIds: ['user-1', 'user-2'],
    tcpaConsentCollected: true,
    intakeFormsDeployed: true,
    calendarConnected: true,
    isActive: true,
  },
  {
    id: 'comp-2',
    tenantId: 'oakwood-law',
    name: 'Oakwood Law – Westside',
    slug: 'oakwood-westside',
    status: 'pending_setup',
    createdAt: '2025-11-10T11:15:00Z',
    updatedAt: '2025-11-15T11:45:00Z',
    timezone: 'America/Los_Angeles',
    addressLine1: '2500 Santa Monica Blvd',
    city: 'Santa Monica',
    state: 'CA',
    postalCode: '90401',
    country: 'US',
    assignedAttorneyIds: ['user-3'],
    tcpaConsentCollected: false,
    intakeFormsDeployed: false,
    calendarConnected: false,
    isActive: true,
  },
  {
    id: 'comp-3',
    tenantId: 'harbor-legal',
    name: 'Harbor Legal – Miami',
    slug: 'harbor-miami',
    status: 'active',
    createdAt: '2025-06-20T08:30:00Z',
    updatedAt: '2025-11-12T16:00:00Z',
    calendarId: 'cal-harbor-intake',
    timezone: 'America/New_York',
    addressLine1: '600 Biscayne Blvd, Floor 8',
    city: 'Miami',
    state: 'FL',
    postalCode: '33132',
    country: 'US',
    assignedAttorneyIds: ['user-2', 'user-4'],
    tcpaConsentCollected: true,
    intakeFormsDeployed: true,
    calendarConnected: true,
    isActive: true,
  },
  {
    id: 'comp-4',
    tenantId: 'sunrise-law',
    name: 'Sunrise Workers Comp – Houston',
    slug: 'sunrise-houston',
    status: 'inactive',
    createdAt: '2024-02-10T09:00:00Z',
    updatedAt: '2025-03-10T09:00:00Z',
    timezone: 'America/Chicago',
    addressLine1: '101 Main Street',
    city: 'Houston',
    state: 'TX',
    postalCode: '77002',
    country: 'US',
    assignedAttorneyIds: ['user-1'],
    tcpaConsentCollected: true,
    intakeFormsDeployed: false,
    calendarConnected: false,
    isActive: false,
  },
  {
    id: 'comp-5',
    tenantId: 'cliffside-law',
    name: 'Cliffside Trial Lawyers – Manhattan',
    slug: 'cliffside-manhattan',
    status: 'pending_setup',
    createdAt: '2025-11-14T13:00:00Z',
    updatedAt: '2025-11-16T08:45:00Z',
    timezone: 'America/New_York',
    addressLine1: '500 5th Ave, 25th Floor',
    city: 'New York',
    state: 'NY',
    postalCode: '10110',
    country: 'US',
    assignedAttorneyIds: [],
    tcpaConsentCollected: false,
    intakeFormsDeployed: false,
    calendarConnected: false,
    isActive: true,
  },
]

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
}

function getStatusPillClasses(status: CompanyStatus): string {
  const base = 'inline-flex rounded-pill px-2.5 py-[3px] text-[11px] font-semibold'
  if (status === 'active') {
    return `${base} bg-emerald-500/10 text-emerald-300`
  }
  if (status === 'pending_setup') {
    return `${base} bg-tv-accent-warning/10 text-tv-accent-warning`
  }
  return `${base} bg-tv-bg-primary text-tv-text-secondary`
}

function getProvisioningIconClasses(ok: boolean): string {
  return ok ? 'text-emerald-300' : 'text-tv-text-secondary'
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<TenantCompany[]>(MOCK_TENANT_COMPANIES)
  const [statusFilter, setStatusFilter] = useState<'all' | CompanyStatus>('all')
  const [showInactive, setShowInactive] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [addFormError, setAddFormError] = useState<string | null>(null)

  const [newCompany, setNewCompany] = useState<{
    name: string
    slug: string
    status: CompanyStatus
    calendarId?: string
    timezone: string
    addressLine1: string
    city: string
    state: string
    postalCode: string
    country: string
    assignedAttorneyIds: string[]
    tcpaConsentCollected: boolean
    intakeFormsDeployed: boolean
    calendarConnected: boolean
  }>({
    name: '',
    slug: '',
    status: 'pending_setup',
    calendarId: undefined,
    timezone: 'America/Los_Angeles',
    addressLine1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'US',
    assignedAttorneyIds: [],
    tcpaConsentCollected: false,
    intakeFormsDeployed: false,
    calendarConnected: false,
  })

  const filteredCompanies = useMemo(() => {
    return companies.filter((company) => {
      if (!showInactive && !company.isActive) return false
      if (statusFilter !== 'all' && company.status !== statusFilter) return false
      if (!searchQuery) return true
      const q = searchQuery.toLowerCase()
      return (
        company.name.toLowerCase().includes(q) || company.slug.toLowerCase().includes(q)
      )
    })
  }, [companies, statusFilter, showInactive, searchQuery])

  const totalCompanies = companies.length
  const activeCompanies = companies.filter((c) => c.status === 'active' && c.isActive).length
  const pendingCompanies = companies.filter(
    (c) => c.status === 'pending_setup' && c.isActive,
  ).length
  const atRiskCompanies = companies.filter(
    (c) => c.status === 'active' && (!c.calendarConnected || !c.intakeFormsDeployed),
  ).length

  function handleOpenAddCompany() {
    setAddFormError(null)
    setNewCompany({
      name: '',
      slug: '',
      status: 'pending_setup',
      calendarId: undefined,
      timezone: 'America/Los_Angeles',
      addressLine1: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'US',
      assignedAttorneyIds: [],
      tcpaConsentCollected: false,
      intakeFormsDeployed: false,
      calendarConnected: false,
    })
    setShowAddModal(true)
  }

  function handleNameChange(name: string) {
    const slugFromName =
      name && !newCompany.slug
        ? name
            .toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .trim()
            .replace(/\s+/g, '-')
        : newCompany.slug
    setNewCompany((prev) => ({ ...prev, name, slug: slugFromName }))
  }

  function handleToggleAttorney(id: string) {
    setNewCompany((prev) => {
      const exists = prev.assignedAttorneyIds.includes(id)
      return {
        ...prev,
        assignedAttorneyIds: exists
          ? prev.assignedAttorneyIds.filter((x) => x !== id)
          : [...prev.assignedAttorneyIds, id],
      }
    })
  }

  function validateNewCompany(): boolean {
    if (!newCompany.name.trim()) {
      setAddFormError('Company name is required.')
      return false
    }
    if (!newCompany.slug.trim()) {
      setAddFormError('Slug is required.')
      return false
    }
    const slugExists = companies.some(
      (c) => c.slug.toLowerCase() === newCompany.slug.toLowerCase(),
    )
    if (slugExists) {
      setAddFormError('Slug must be unique within this tenant.')
      return false
    }
    if (newCompany.status === 'active') {
      if (!newCompany.calendarId) {
        setAddFormError('Active companies must have a calendar selected.')
        return false
      }
      if (!newCompany.tcpaConsentCollected || !newCompany.intakeFormsDeployed) {
        setAddFormError(
          'Active companies must have TCPA consent and intake forms deployed.',
        )
        return false
      }
    }
    setAddFormError(null)
    return true
  }

  function handleCreateCompany() {
    if (!validateNewCompany()) return

    const now = new Date().toISOString()
    const created: TenantCompany = {
      id: `comp-${companies.length + 1}`,
      tenantId: 'oakwood-law',
      name: newCompany.name.trim(),
      slug: newCompany.slug.trim(),
      status: newCompany.status,
      createdAt: now,
      updatedAt: now,
      calendarId: newCompany.calendarId,
      timezone: newCompany.timezone,
      addressLine1: newCompany.addressLine1 || undefined,
      city: newCompany.city || undefined,
      state: newCompany.state || undefined,
      postalCode: newCompany.postalCode || undefined,
      country: newCompany.country || undefined,
      assignedAttorneyIds: newCompany.assignedAttorneyIds,
      tcpaConsentCollected: newCompany.tcpaConsentCollected,
      intakeFormsDeployed: newCompany.intakeFormsDeployed,
      calendarConnected: !!newCompany.calendarId && newCompany.calendarConnected,
      isActive: newCompany.status !== 'inactive',
    }

    setCompanies((prev) => [created, ...prev])
    setShowAddModal(false)
  }

  function handleDeactivateCompany(id: string) {
    setPendingDeleteId(id)
  }

  function confirmDeactivateCompany() {
    if (!pendingDeleteId) return
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === pendingDeleteId
          ? { ...c, isActive: false, status: 'inactive', updatedAt: new Date().toISOString() }
          : c,
      ),
    )
    setPendingDeleteId(null)
  }

  function cancelDeactivateCompany() {
    setPendingDeleteId(null)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Companies</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage firm offices, practice groups, and DBAs under each tenant.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleOpenAddCompany}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 font-medium text-tv-text-primary shadow-md"
          >
            + Add company
          </button>
        </div>
      </div>

      {/* Stats row */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Total companies
            </span>
            <span className="rounded-pill bg-tv-bg-primary px-2 py-[2px] text-[10px] text-tv-text-secondary">
              Across all tenants
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {totalCompanies}
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-tv-bg-primary">
            <div className="h-1.5 w-2/3 rounded-full bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary" />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Active
            </span>
            <span className="rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] text-emerald-300">
              Intake live
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {activeCompanies}
          </div>
          <p className="mt-2 text-[11px] text-tv-text-secondary">
            Offices currently receiving intake traffic.
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              Pending setup
            </span>
            <span className="rounded-pill bg-tv-accent-warning/10 px-2 py-[2px] text-[10px] text-tv-accent-warning">
              Needs attention
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {pendingCompanies}
          </div>
          <p className="mt-2 text-[11px] text-tv-text-secondary">
            Awaiting calendar connection and intake form deployment.
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
              At-risk
            </span>
            <span className="rounded-pill bg-tv-accent-danger/10 px-2 py-[2px] text-[10px] text-tv-accent-danger">
              Provisioning gaps
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {atRiskCompanies}
          </div>
          <p className="mt-2 text-[11px] text-tv-text-secondary">
            Active companies missing calendar or intake forms.
          </p>
        </div>
      </section>

      {/* Filter bar */}
      <section className="flex flex-col gap-3 rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'pending_setup', label: 'Pending setup' },
            { id: 'inactive', label: 'Inactive' },
          ].map((opt) => {
            const isActive = statusFilter === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id as typeof statusFilter)}
                className={`rounded-pill border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                    : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 text-tv-text-secondary">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="h-3 w-3 rounded border-tv-border bg-tv-bg-primary text-tv-accent-primary focus:outline-none"
            />
            <span>Show inactive</span>
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="Search by name or slug"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-56 rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Companies table */}
      <section className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="flex flex-col gap-3 border-b border-tv-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-tv-text-primary">All companies</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Offices and practice groups configured under your tenants.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] text-tv-text-secondary">
            <span>
              Showing{' '}
              <span className="font-medium text-tv-text-primary">
                {filteredCompanies.length}
              </span>{' '}
              of {companies.length}
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-xs md:text-sm">
            <thead>
              <tr className="bg-tv-bg-primary/40">
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Company
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Provisioning
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Attorneys
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Timezone / Location
                </th>
                <th className="px-6 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredCompanies.length > 0 ? (
                filteredCompanies.map((company, idx) => {
                  const rowBg =
                    idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-primary/60'
                  const assignedCount = company.assignedAttorneyIds.length

                  const calendarOk = company.calendarConnected && !!company.calendarId
                  const consentOk = company.tcpaConsentCollected
                  const formsOk = company.intakeFormsDeployed

                  const cityState =
                    company.city && company.state
                      ? `${company.city}, ${company.state}`
                      : company.city || company.state || ''

                  return (
                    <tr
                      key={company.id}
                      className={`border-t border-tv-border ${rowBg} transition-colors hover:bg-tv-accent-primary/5`}
                    >
                      <td className="whitespace-nowrap px-6 py-3 align-top">
                        <div className="text-sm font-medium text-tv-text-primary">
                          {company.name}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-tv-text-secondary">
                          <span className="rounded-pill bg-tv-bg-primary px-2 py-[2px]">
                            {company.slug}
                          </span>
                          <span className="h-1 w-1 rounded-full bg-tv-border" />
                          <span>Created {formatDate(company.createdAt)}</span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-6 py-3 align-top">
                        <span className={getStatusPillClasses(company.status)}>
                          {company.status === 'pending_setup'
                            ? 'Pending setup'
                            : company.status.charAt(0).toUpperCase() +
                              company.status.slice(1)}
                        </span>
                        {company.status === 'pending_setup' && (
                          <p
                            className="mt-1 text-[10px] text-tv-text-secondary"
                            title="Awaiting calendar connection and intake form deployment."
                          >
                            Awaiting calendar & intake form configuration.
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-6 py-3 align-top">
                        <div className="flex flex-col gap-1 text-[11px] text-tv-text-secondary">
                          <div className="flex items-center gap-2">
                            <span className={getProvisioningIconClasses(calendarOk)}>●</span>
                            <span>Calendar</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={getProvisioningIconClasses(formsOk)}>●</span>
                            <span>Intake forms</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={getProvisioningIconClasses(consentOk)}>●</span>
                            <span>TCPA consent</span>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-6 py-3 align-top">
                        <div className="flex items-center gap-2 text-[11px] text-tv-text-secondary">
                          {assignedCount === 0 && <span>No attorneys assigned</span>}
                          {assignedCount > 0 && (
                            <>
                              <div className="flex -space-x-1">
                                {company.assignedAttorneyIds.slice(0, 2).map((id) => {
                                  const user = MOCK_TENANT_USERS.find((u) => u.id === id)
                                  const initials = user
                                    ? user.name
                                        .split(' ')
                                        .map((part) => part[0])
                                        .join('')
                                    : 'AT'
                                  return (
                                    <div
                                      key={id}
                                      className="flex h-6 w-6 items-center justify-center rounded-full border border-tv-bg-primary bg-tv-bg-secondary text-[10px] font-medium text-tv-text-secondary"
                                    >
                                      {initials}
                                    </div>
                                  )
                                })}
                              </div>
                              {assignedCount > 2 && (
                                <span className="rounded-pill bg-tv-bg-primary px-2 py-[2px] text-[10px]">
                                  +{assignedCount - 2}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-6 py-3 align-top">
                        <div className="text-[11px] text-tv-text-secondary">
                          <span className="font-medium text-tv-text-primary">
                            {company.timezone}
                          </span>
                          {cityState && (
                            <div className="mt-1 text-tv-text-secondary">{cityState}</div>
                          )}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-6 py-3 align-top text-right">
                        <div className="flex items-center justify-end gap-2 text-[11px]">
                          <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
                            Edit
                          </button>
                          <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
                            View details
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeactivateCompany(company.id)}
                            className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary"
                          >
                            Deactivate
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                  >
                    No companies match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Compliance & safety note */}
        <div className="mt-4 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-[11px] text-tv-text-secondary">
          <p className="font-medium text-tv-text-primary">Compliance note</p>
          <p className="mt-1">
            Companies must complete setup before going live. Ensure calendar, consent, and intake
            forms are configured. TrueVow Intake™ uses deterministic FSM only; no generative AI,
            LLMs, or ML are used in intake decisions.
          </p>
        </div>
      </section>

      {/* Add company modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-2xl rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-lg">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-tv-text-primary">Add company</h2>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Create a new office or practice group under this tenant. Companies marked as
                  active must have calendar, consent, and intake forms configured.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-sm text-tv-text-secondary hover:text-tv-text-primary"
              >
                ✕
              </button>
            </div>

            {addFormError && (
              <div className="mt-3 rounded-md border border-tv-accent-danger/40 bg-tv-accent-danger/10 px-3 py-2 text-[11px] text-tv-accent-danger">
                {addFormError}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Company name</label>
                <input
                  type="text"
                  value={newCompany.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  placeholder="Oakwood Law – Downtown"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Slug</label>
                <input
                  type="text"
                  value={newCompany.slug}
                  onChange={(e) =>
                    setNewCompany((prev) => ({ ...prev, slug: e.target.value }))
                  }
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  placeholder="oakwood-downtown"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Status</label>
                <select
                  value={newCompany.status}
                  onChange={(e) =>
                    setNewCompany((prev) => ({
                      ...prev,
                      status: e.target.value as CompanyStatus,
                    }))
                  }
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="pending_setup">Pending setup</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Calendar</label>
                <select
                  value={newCompany.calendarId || ''}
                  onChange={(e) =>
                    setNewCompany((prev) => ({
                      ...prev,
                      calendarId: e.target.value || undefined,
                    }))
                  }
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="">Select calendar (optional)</option>
                  {MOCK_TENANT_CALENDARS.map((cal) => (
                    <option key={cal.id} value={cal.id}>
                      {cal.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Timezone</label>
                <select
                  value={newCompany.timezone}
                  onChange={(e) =>
                    setNewCompany((prev) => ({ ...prev, timezone: e.target.value }))
                  }
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="America/Los_Angeles">Pacific (PT)</option>
                  <option value="America/Denver">Mountain (MT)</option>
                  <option value="America/Chicago">Central (CT)</option>
                  <option value="America/New_York">Eastern (ET)</option>
                </select>
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Address line 1</label>
                <input
                  type="text"
                  value={newCompany.addressLine1}
                  onChange={(e) =>
                    setNewCompany((prev) => ({ ...prev, addressLine1: e.target.value }))
                  }
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  placeholder="123 Main Street, Suite 100"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">City</label>
                <input
                  type="text"
                  value={newCompany.city}
                  onChange={(e) =>
                    setNewCompany((prev) => ({ ...prev, city: e.target.value }))
                  }
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">State / Province</label>
                <input
                  type="text"
                  value={newCompany.state}
                  onChange={(e) =>
                    setNewCompany((prev) => ({ ...prev, state: e.target.value }))
                  }
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Postal code</label>
                <input
                  type="text"
                  value={newCompany.postalCode}
                  onChange={(e) =>
                    setNewCompany((prev) => ({ ...prev, postalCode: e.target.value }))
                  }
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-tv-text-primary">Assigned attorneys</span>
                  <span className="text-[11px] text-tv-text-secondary">
                    Non-client roles only
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {MOCK_TENANT_USERS.filter((u) => u.role !== 'staff').map((user) => {
                    const selected = newCompany.assignedAttorneyIds.includes(user.id)
                    return (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => handleToggleAttorney(user.id)}
                        className={`rounded-pill border px-3 py-1 text-[11px] ${
                          selected
                            ? 'border-tv-accent-primary bg-tv-accent-primary/10 text-tv-accent-primary'
                            : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                        }`}
                      >
                        {user.name}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-tv-text-primary">Go-live requirements</span>
                  <span className="rounded-pill bg-tv-accent-warning/10 px-2 py-[2px] text-[10px] text-tv-accent-warning">
                    Active only
                  </span>
                </div>
                <p className="text-[11px] text-tv-text-secondary">
                  Companies marked as <span className="font-medium">active</span> must have:
                </p>
                <ul className="mt-1 space-y-1 text-[11px] text-tv-text-secondary">
                  <li>• A connected calendar</li>
                  <li>• TCPA consent collection configured</li>
                  <li>• Intake forms deployed for all enabled channels</li>
                </ul>
                <div className="mt-2 space-y-1 text-[11px]">
                  <label className="flex items-center gap-2 text-tv-text-secondary">
                    <input
                      type="checkbox"
                      checked={newCompany.calendarConnected}
                      onChange={(e) =>
                        setNewCompany((prev) => ({
                          ...prev,
                          calendarConnected: e.target.checked,
                        }))
                      }
                      className="h-3 w-3 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                    />
                    <span>Calendar connected</span>
                  </label>
                  <label className="flex items-center gap-2 text-tv-text-secondary">
                    <input
                      type="checkbox"
                      checked={newCompany.intakeFormsDeployed}
                      onChange={(e) =>
                        setNewCompany((prev) => ({
                          ...prev,
                          intakeFormsDeployed: e.target.checked,
                        }))
                      }
                      className="h-3 w-3 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                    />
                    <span>Intake forms deployed</span>
                  </label>
                  <label className="flex items-center gap-2 text-tv-text-secondary">
                    <input
                      type="checkbox"
                      checked={newCompany.tcpaConsentCollected}
                      onChange={(e) =>
                        setNewCompany((prev) => ({
                          ...prev,
                          tcpaConsentCollected: e.target.checked,
                        }))
                      }
                      className="h-3 w-3 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                    />
                    <span>TCPA consent flow configured</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 text-xs">
              <div className="text-[11px] text-tv-text-secondary">
                TrueVow v4.0+ uses no generative AI, LLMs, or ML in intake decisions. All outputs
                remain deterministic and auditable for Bar compliance.
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateCompany}
                  className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 font-medium text-tv-text-primary shadow-md"
                >
                  Create company
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Deactivate confirmation */}
      {pendingDeleteId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-md rounded-lg border border-tv-border bg-tv-bg-secondary p-5 shadow-lg">
            <h2 className="text-lg font-semibold text-tv-text-primary">Deactivate company</h2>
            <p className="mt-2 text-xs text-tv-text-secondary">
              This will deactivate the company. Clients and historical data remain, but new intake
              traffic will no longer be routed here. Proceed?
            </p>
            <div className="mt-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={cancelDeactivateCompany}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeactivateCompany}
                className="rounded-pill bg-tv-accent-danger px-4 py-2 font-medium text-tv-text-primary shadow-md"
              >
                Deactivate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


