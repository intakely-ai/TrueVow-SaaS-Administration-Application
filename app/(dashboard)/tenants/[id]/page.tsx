'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface Tenant {
  tenant_id: string
  firm_name: string
  firm_legal_name?: string
  slug: string
  primary_contact_name?: string
  primary_contact_email: string
  primary_contact_phone?: string
  street_address?: string
  city?: string
  state_code?: string
  zip_code?: string
  country?: string
  practice_areas?: string[]
  account_status: string
  region?: string
  subscription?: any
  usage?: {
    currentMonthCalls: number
    currentMonthBookings: number
  }
}

interface ModuleAccess {
  enabled: boolean
  requiredPlan: string
  canOverride: boolean
  isOverridden: boolean
}

interface ModulesData {
  intake: ModuleAccess
  draft: ModuleAccess
  settle: ModuleAccess
  connect: ModuleAccess
  verify: ModuleAccess
  plan: {
    plan_id: string
    plan_name: string
    plan_slug: string
    tier_name: string
  }
}

export default function TenantDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [modulesData, setModulesData] = useState<ModulesData | null>(null)
  const [modulesLoading, setModulesLoading] = useState(false)
  const [usageLimits, setUsageLimits] = useState<any>(null)
  const [usageLimitsLoading, setUsageLimitsLoading] = useState(false)
  const [editingLimit, setEditingLimit] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    firm_name: '',
    firm_legal_name: '',
    slug: '',
    primary_contact_name: '',
    primary_contact_email: '',
    primary_contact_phone: '',
    street_address: '',
    city: '',
    state_code: '',
    zip_code: '',
    country: 'US',
    practice_areas: [] as string[],
    account_status: 'trial',
    region: 'US · CA',
  })

  useEffect(() => {
    fetchTenant()
    fetchModules()
    fetchUsageLimits()
  }, [params.id])

  async function fetchTenant() {
    try {
      setLoading(true)
      const response = await fetch(`/api/v1/tenants/${params.id}`)
      if (!response.ok) throw new Error('Failed to fetch tenant')
      const data = await response.json()
      setTenant(data.tenant)
      setFormData({
        firm_name: data.tenant.firm_name || '',
        firm_legal_name: data.tenant.firm_legal_name || '',
        slug: data.tenant.slug || '',
        primary_contact_name: data.tenant.primary_contact_name || '',
        primary_contact_email: data.tenant.primary_contact_email || '',
        primary_contact_phone: data.tenant.primary_contact_phone || '',
        street_address: data.tenant.street_address || '',
        city: data.tenant.city || '',
        state_code: data.tenant.state_code || '',
        zip_code: data.tenant.zip_code || '',
        country: data.tenant.country || 'US',
        practice_areas: data.tenant.practice_areas || [],
        account_status: data.tenant.account_status || 'trial',
        region: data.tenant.region || 'US · CA',
      })
    } catch (error: any) {
      console.error('Error fetching tenant:', error)
      alert(`Error: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function fetchModules() {
    try {
      setModulesLoading(true)
      const response = await fetch(`/api/v1/tenants/${params.id}/modules`)
      if (!response.ok) throw new Error('Failed to fetch modules')
      const data = await response.json()
      setModulesData(data)
    } catch (error: any) {
      console.error('Error fetching modules:', error)
    } finally {
      setModulesLoading(false)
    }
  }

  async function fetchUsageLimits() {
    try {
      setUsageLimitsLoading(true)
      const response = await fetch(`/api/v1/tenants/${params.id}/usage-limits`)
      if (!response.ok) throw new Error('Failed to fetch usage limits')
      const data = await response.json()
      setUsageLimits(data)
    } catch (error: any) {
      console.error('Error fetching usage limits:', error)
    } finally {
      setUsageLimitsLoading(false)
    }
  }

  async function handleLimitUpdate(limitType: string, limitValue: number | null, unlimited: boolean) {
    try {
      const response = await fetch(`/api/v1/tenants/${params.id}/usage-limits`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limitType, limitValue, unlimited }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update limit')
      }

      setEditingLimit(null)
      fetchUsageLimits()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  async function handleModuleToggle(module: string, enabled: boolean) {
    try {
      const response = await fetch(`/api/v1/tenants/${params.id}/modules`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ module, enabled }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update module')
      }

      // Refresh modules data
      fetchModules()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  async function handleSave() {
    try {
      const response = await fetch(`/api/v1/tenants/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update tenant')
      }

      alert('Tenant updated successfully!')
      setEditing(false)
      fetchTenant()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading tenant...</p>
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Tenant not found</p>
        <Link href="/tenants" className="mt-4 text-sm text-tv-accent-primary hover:underline">
          ← Back to Tenants
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            {editing ? 'Edit Tenant' : tenant.firm_name}
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">Tenant ID: {tenant.tenant_id}</p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={() => {
                  setEditing(false)
                  fetchTenant()
                }}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
              >
                Save Changes
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setEditing(true)}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                Edit
              </button>
              <Link
                href="/tenants"
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                ← Back to Tenants
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tenant Details */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Tenant Information</h2>
          {editing ? (
            <div className="space-y-4">
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Firm Name *</label>
                <input
                  type="text"
                  value={formData.firm_name}
                  onChange={(e) => setFormData({ ...formData, firm_name: e.target.value })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Legal Name</label>
                <input
                  type="text"
                  value={formData.firm_legal_name}
                  onChange={(e) => setFormData({ ...formData, firm_legal_name: e.target.value })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Slug *</label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Status</label>
                <select
                  value={formData.account_status}
                  onChange={(e) => setFormData({ ...formData, account_status: e.target.value })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="trial">Trial</option>
                  <option value="active">Active</option>
                  <option value="at_risk">At Risk</option>
                  <option value="suspended">Suspended</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Primary Contact Email *</label>
                <input
                  type="email"
                  value={formData.primary_contact_email}
                  onChange={(e) => setFormData({ ...formData, primary_contact_email: e.target.value })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium text-tv-text-primary">Primary Contact Phone</label>
                <input
                  type="tel"
                  value={formData.primary_contact_phone}
                  onChange={(e) => setFormData({ ...formData, primary_contact_phone: e.target.value })}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <dl className="space-y-4">
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Firm Name</dt>
                <dd className="mt-1 text-sm text-tv-text-primary">{tenant.firm_name}</dd>
              </div>
              {tenant.firm_legal_name && (
                <div>
                  <dt className="text-xs font-medium text-tv-text-secondary">Legal Name</dt>
                  <dd className="mt-1 text-sm text-tv-text-primary">{tenant.firm_legal_name}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Slug</dt>
                <dd className="mt-1 text-sm text-tv-text-primary">{tenant.slug}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Status</dt>
                <dd className="mt-1">
                  <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${
                    tenant.account_status === 'active' ? 'bg-emerald-500/10 text-emerald-300' :
                    tenant.account_status === 'trial' ? 'bg-tv-accent-primary/10 text-tv-accent-primary' :
                    tenant.account_status === 'at_risk' ? 'bg-tv-accent-warning/10 text-tv-accent-warning' :
                    'bg-tv-bg-primary text-tv-text-secondary'
                  }`}>
                    {tenant.account_status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Primary Contact Email</dt>
                <dd className="mt-1 text-sm text-tv-text-primary">{tenant.primary_contact_email}</dd>
              </div>
              {tenant.primary_contact_phone && (
                <div>
                  <dt className="text-xs font-medium text-tv-text-secondary">Primary Contact Phone</dt>
                  <dd className="mt-1 text-sm text-tv-text-primary">{tenant.primary_contact_phone}</dd>
                </div>
              )}
            </dl>
          )}
        </div>

        {/* Subscription & Usage */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Subscription & Usage</h2>
          {tenant.subscription ? (
            <dl className="space-y-4">
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Plan</dt>
                <dd className="mt-1 text-sm text-tv-text-primary">
                  {tenant.subscription.pricing_tier?.tier_name || 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Status</dt>
                <dd className="mt-1">
                  <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${
                    tenant.subscription.status === 'active' ? 'bg-emerald-500/10 text-emerald-300' :
                    'bg-tv-bg-primary text-tv-text-secondary'
                  }`}>
                    {tenant.subscription.status}
                  </span>
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-tv-text-secondary">No active subscription</p>
          )}
          {tenant.usage && (
            <div className="mt-4 space-y-2">
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Calls This Month</dt>
                <dd className="mt-1 text-sm text-tv-text-primary">{tenant.usage.currentMonthCalls}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-tv-text-secondary">Bookings This Month</dt>
                <dd className="mt-1 text-sm text-tv-text-primary">{tenant.usage.currentMonthBookings}</dd>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Module Access Control */}
      {modulesData && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Module Access</h2>
          <p className="text-xs text-tv-text-secondary mb-4">
            Current Plan: <span className="font-medium text-tv-text-primary">{modulesData.plan.plan_name}</span>
            {modulesData.plan.tier_name && (
              <span className="ml-2 text-tv-text-secondary">({modulesData.plan.tier_name})</span>
            )}
          </p>
          
          <div className="space-y-3">
            {/* Intake Module */}
            <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-tv-text-primary">Intake</h3>
                  <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-emerald-500/10 text-emerald-300">
                    Included in all plans
                  </span>
                </div>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Core intake module for handling calls and leads
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${
                  modulesData.intake.enabled ? 'text-emerald-300' : 'text-tv-text-secondary'
                }`}>
                  {modulesData.intake.enabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  disabled
                  className="relative inline-flex h-6 w-11 items-center rounded-full bg-emerald-500/20 cursor-not-allowed opacity-50"
                >
                  <span className="inline-block h-4 w-4 translate-x-6 transform rounded-full bg-emerald-300 transition" />
                </button>
              </div>
            </div>

            {/* Draft Module */}
            <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-tv-text-primary">Draft</h3>
                  <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${
                    modulesData.draft.requiredPlan === 'pro' ? 'bg-tv-accent-primary/10 text-tv-accent-primary' :
                    'bg-tv-bg-primary text-tv-text-secondary'
                  }`}>
                    Requires {modulesData.draft.requiredPlan === 'pro' ? 'Pro' : 'Enterprise'} plan
                  </span>
                  {modulesData.draft.isOverridden && (
                    <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-warning/10 text-tv-accent-warning">
                      Overridden
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Document generation and template management
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${
                  modulesData.draft.enabled ? 'text-emerald-300' : 'text-tv-text-secondary'
                }`}>
                  {modulesData.draft.enabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  onClick={() => handleModuleToggle('draft', !modulesData.draft.enabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    modulesData.draft.enabled ? 'bg-emerald-500/20' : 'bg-tv-bg-primary'
                  }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    modulesData.draft.enabled ? 'translate-x-6 bg-emerald-300' : 'translate-x-1 bg-tv-text-secondary'
                  }`} />
                </button>
              </div>
            </div>

            {/* Settle Module */}
            <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-tv-text-primary">Settle</h3>
                  <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-primary/10 text-tv-accent-primary">
                    Requires Enterprise plan
                  </span>
                  {modulesData.settle.isOverridden && (
                    <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-warning/10 text-tv-accent-warning">
                      Overridden
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Settlement negotiation and offer management
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${
                  modulesData.settle.enabled ? 'text-emerald-300' : 'text-tv-text-secondary'
                }`}>
                  {modulesData.settle.enabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  onClick={() => handleModuleToggle('settle', !modulesData.settle.enabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    modulesData.settle.enabled ? 'bg-emerald-500/20' : 'bg-tv-bg-primary'
                  }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    modulesData.settle.enabled ? 'translate-x-6 bg-emerald-300' : 'translate-x-1 bg-tv-text-secondary'
                  }`} />
                </button>
              </div>
            </div>

            {/* Connect Module */}
            <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-tv-text-primary">Connect</h3>
                  <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-primary/10 text-tv-accent-primary">
                    Requires Enterprise plan
                  </span>
                  {modulesData.connect.isOverridden && (
                    <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-warning/10 text-tv-accent-warning">
                      Overridden
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Referral network and partner connections
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${
                  modulesData.connect.enabled ? 'text-emerald-300' : 'text-tv-text-secondary'
                }`}>
                  {modulesData.connect.enabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  onClick={() => handleModuleToggle('connect', !modulesData.connect.enabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    modulesData.connect.enabled ? 'bg-emerald-500/20' : 'bg-tv-bg-primary'
                  }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    modulesData.connect.enabled ? 'translate-x-6 bg-emerald-300' : 'translate-x-1 bg-tv-text-secondary'
                  }`} />
                </button>
              </div>
            </div>

            {/* Verify Module */}
            <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-tv-text-primary">Verify</h3>
                  <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-primary/10 text-tv-accent-primary">
                    Requires Enterprise plan
                  </span>
                  {modulesData.verify.isOverridden && (
                    <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-warning/10 text-tv-accent-warning">
                      Overridden
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Identity verification and compliance checks
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${
                  modulesData.verify.enabled ? 'text-emerald-300' : 'text-tv-text-secondary'
                }`}>
                  {modulesData.verify.enabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  onClick={() => handleModuleToggle('verify', !modulesData.verify.enabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    modulesData.verify.enabled ? 'bg-emerald-500/20' : 'bg-tv-bg-primary'
                  }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    modulesData.verify.enabled ? 'translate-x-6 bg-emerald-300' : 'translate-x-1 bg-tv-text-secondary'
                  }`} />
                </button>
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs text-tv-text-secondary">
            <span className="font-medium">Note:</span> Module overrides allow you to enable modules for specific tenants even if they're not included in their current plan. This is useful for custom deals or beta testing.
          </p>
        </div>
      )}

      {modulesLoading && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <p className="text-sm text-tv-text-secondary">Loading module access...</p>
        </div>
      )}

      {/* Usage Limits Management */}
      {usageLimits && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-tv-text-primary">Usage Limits</h2>
            {usageLimits.hasOverrides && (
              <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-warning/10 text-tv-accent-warning">
                Custom Limits Applied
              </span>
            )}
          </div>
          <p className="text-xs text-tv-text-secondary mb-4">
            Current Plan: <span className="font-medium text-tv-text-primary">{usageLimits.plan.plan_name}</span>
          </p>

          <div className="space-y-4">
            {/* Calls Limit */}
            {usageLimits.limits.calls && (
              <div className="rounded-md border border-tv-border bg-tv-bg-primary p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-sm font-medium text-tv-text-primary">{usageLimits.limits.calls.label}</h3>
                    <p className="text-xs text-tv-text-secondary mt-1">
                      {usageLimits.limits.calls.current.toLocaleString()} / {usageLimits.limits.calls.limit !== null ? usageLimits.limits.calls.limit.toLocaleString() : 'Unlimited'} {usageLimits.limits.calls.unit}
                    </p>
                  </div>
                  {editingLimit === 'calls' ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        defaultValue={usageLimits.limits.calls.limit || ''}
                        className="w-24 rounded-md border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                        placeholder="Limit"
                        min="0"
                      />
                      <button
                        onClick={() => {
                          const input = document.querySelector('input[type="number"]') as HTMLInputElement
                          const value = input ? parseInt(input.value) : null
                          handleLimitUpdate('calls', value, false)
                        }}
                        className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-1 text-xs font-medium text-tv-text-primary shadow-md"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setEditingLimit(null)
                        }}
                        className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setEditingLimit('calls')}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Edit Limit
                    </button>
                  )}
                </div>
                {usageLimits.limits.calls.limit !== null && (
                  <div className="mt-2">
                    <div className="h-2 w-full rounded-full bg-tv-bg-secondary overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          usageLimits.limits.calls.exceeded ? 'bg-red-500' :
                          usageLimits.limits.calls.warning ? 'bg-tv-accent-warning' :
                          'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, usageLimits.limits.calls.percentage || 0)}%` }}
                      />
                    </div>
                    <p className="text-xs text-tv-text-secondary mt-1">
                      {usageLimits.limits.calls.percentage}% used
                      {usageLimits.limits.calls.exceeded && (
                        <span className="ml-2 text-red-400 font-medium">Limit exceeded!</span>
                      )}
                      {usageLimits.limits.calls.warning && !usageLimits.limits.calls.exceeded && (
                        <span className="ml-2 text-tv-accent-warning font-medium">Approaching limit</span>
                      )}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Users Limit */}
            {usageLimits.limits.users && (
              <div className="rounded-md border border-tv-border bg-tv-bg-primary p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-sm font-medium text-tv-text-primary">{usageLimits.limits.users.label}</h3>
                    <p className="text-xs text-tv-text-secondary mt-1">
                      {usageLimits.limits.users.current.toLocaleString()} / {usageLimits.limits.users.limit !== null ? usageLimits.limits.users.limit.toLocaleString() : 'Unlimited'} {usageLimits.limits.users.unit}
                    </p>
                  </div>
                  {editingLimit === 'users' ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        defaultValue={usageLimits.limits.users.limit || ''}
                        className="w-24 rounded-md border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                        placeholder="Limit"
                        min="0"
                      />
                      <button
                        onClick={() => {
                          const input = document.querySelectorAll('input[type="number"]')[1] as HTMLInputElement
                          const value = input ? parseInt(input.value) : null
                          handleLimitUpdate('users', value, false)
                        }}
                        className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-1 text-xs font-medium text-tv-text-primary shadow-md"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingLimit(null)}
                        className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setEditingLimit('users')}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Edit Limit
                    </button>
                  )}
                </div>
                {usageLimits.limits.users.limit !== null && (
                  <div className="mt-2">
                    <div className="h-2 w-full rounded-full bg-tv-bg-secondary overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          usageLimits.limits.users.exceeded ? 'bg-red-500' :
                          usageLimits.limits.users.warning ? 'bg-tv-accent-warning' :
                          'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, usageLimits.limits.users.percentage || 0)}%` }}
                      />
                    </div>
                    <p className="text-xs text-tv-text-secondary mt-1">
                      {usageLimits.limits.users.percentage}% used
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Storage Limit */}
            {usageLimits.limits.storage && (
              <div className="rounded-md border border-tv-border bg-tv-bg-primary p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-sm font-medium text-tv-text-primary">{usageLimits.limits.storage.label}</h3>
                    <p className="text-xs text-tv-text-secondary mt-1">
                      {usageLimits.limits.storage.current.toFixed(1)} / {usageLimits.limits.storage.limit !== null ? usageLimits.limits.storage.limit.toLocaleString() : 'Unlimited'} {usageLimits.limits.storage.unit}
                    </p>
                  </div>
                  {editingLimit === 'storage' ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        defaultValue={usageLimits.limits.storage.limit || ''}
                        className="w-24 rounded-md border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                        placeholder="Limit"
                        min="0"
                      />
                      <button
                        onClick={() => {
                          const input = document.querySelectorAll('input[type="number"]')[2] as HTMLInputElement
                          const value = input ? parseInt(input.value) : null
                          handleLimitUpdate('storage', value, false)
                        }}
                        className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-1 text-xs font-medium text-tv-text-primary shadow-md"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingLimit(null)}
                        className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setEditingLimit('storage')}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Edit Limit
                    </button>
                  )}
                </div>
                {usageLimits.limits.storage.limit !== null && (
                  <div className="mt-2">
                    <div className="h-2 w-full rounded-full bg-tv-bg-secondary overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          usageLimits.limits.storage.exceeded ? 'bg-red-500' :
                          usageLimits.limits.storage.warning ? 'bg-tv-accent-warning' :
                          'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, usageLimits.limits.storage.percentage || 0)}%` }}
                      />
                    </div>
                    <p className="text-xs text-tv-text-secondary mt-1">
                      {usageLimits.limits.storage.percentage}% used
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* API Requests Limit */}
            {usageLimits.limits.apiRequests && (
              <div className="rounded-md border border-tv-border bg-tv-bg-primary p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-sm font-medium text-tv-text-primary">{usageLimits.limits.apiRequests.label}</h3>
                    <p className="text-xs text-tv-text-secondary mt-1">
                      {usageLimits.limits.apiRequests.current.toLocaleString()} / {usageLimits.limits.apiRequests.limit !== null ? usageLimits.limits.apiRequests.limit.toLocaleString() : 'Unlimited'} {usageLimits.limits.apiRequests.unit}
                    </p>
                  </div>
                  {editingLimit === 'apiRequests' ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        defaultValue={usageLimits.limits.apiRequests.limit || ''}
                        className="w-24 rounded-md border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                        placeholder="Limit"
                        min="0"
                      />
                      <button
                        onClick={() => {
                          const input = document.querySelectorAll('input[type="number"]')[3] as HTMLInputElement
                          const value = input ? parseInt(input.value) : null
                          handleLimitUpdate('apiRequests', value, false)
                        }}
                        className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-1 text-xs font-medium text-tv-text-primary shadow-md"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingLimit(null)}
                        className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setEditingLimit('apiRequests')}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Edit Limit
                    </button>
                  )}
                </div>
                {usageLimits.limits.apiRequests.limit !== null && (
                  <div className="mt-2">
                    <div className="h-2 w-full rounded-full bg-tv-bg-secondary overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          usageLimits.limits.apiRequests.exceeded ? 'bg-red-500' :
                          usageLimits.limits.apiRequests.warning ? 'bg-tv-accent-warning' :
                          'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, usageLimits.limits.apiRequests.percentage || 0)}%` }}
                      />
                    </div>
                    <p className="text-xs text-tv-text-secondary mt-1">
                      {usageLimits.limits.apiRequests.percentage}% used
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="mt-4 text-xs text-tv-text-secondary">
            <span className="font-medium">Note:</span> Custom limits override plan defaults. Set to unlimited by removing the override.
          </p>
        </div>
      )}

      {usageLimitsLoading && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <p className="text-sm text-tv-text-secondary">Loading usage limits...</p>
        </div>
      )}
    </div>
  )
}

