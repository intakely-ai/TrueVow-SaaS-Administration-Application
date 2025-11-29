'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { adminSupabase } from '@/lib/supabaseClient'
import Link from 'next/link'

export default function CreateTenantPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    firm_name: '',
    slug: '',
    primary_contact_email: '',
    primary_contact_phone: '',
    primary_county: '',
    primary_state: '',
    firm_type: 'small_firm',
    status: 'trial',
  })

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    
    // Auto-generate slug from firm name
    if (name === 'firm_name') {
      const slug = value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
      setFormData(prev => ({ ...prev, slug }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Create tenant
      const { data: tenant, error: tenantError } = await adminSupabase
        .from('core_tenants')
        .insert({
          firm_name: formData.firm_name,
          slug: formData.slug,
          primary_contact_email: formData.primary_contact_email,
          primary_contact_phone: formData.primary_contact_phone,
          primary_county: formData.primary_county,
          primary_state: formData.primary_state,
          firm_type: formData.firm_type,
          status: formData.status,
          trial_start_date: formData.status === 'trial' ? new Date().toISOString().split('T')[0] : null,
          trial_end_date: formData.status === 'trial' 
            ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
            : null,
        })
        .select()
        .single()

      if (tenantError) {
        setError(tenantError.message)
        setLoading(false)
        return
      }

      // Get trial plan
      const { data: trialPlan } = await adminSupabase
        .from('pricing_tiers')
        .select('tier_id')
        .eq('tier_code', 'free_trial')
        .single()

      // Create subscription if trial plan exists
      if (trialPlan && formData.status === 'trial') {
        await adminSupabase
          .from('pricing_subscriptions')
          .insert({
            tenant_id: tenant.tenant_id,
            pricing_tier_id: trialPlan.tier_id,
            status: 'active',
            billing_cycle_start: new Date().toISOString().split('T')[0],
            billing_cycle_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            price_per_booking: 0,
          })
      }

      // Redirect to tenant detail page
      router.push(`/dashboard/tenants/${tenant.tenant_id}`)
    } catch (err) {
      setError('An unexpected error occurred')
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Create New Tenant</h1>
          <p className="mt-2 text-gray-600">Add a new law firm to the system</p>
        </div>
        <Link
          href="/dashboard/tenants"
          className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          ← Back to Tenants
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
        {error && (
          <div className="rounded-md bg-red-50 p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="firm_name" className="block text-sm font-medium text-gray-700">
              Firm Name *
            </label>
            <input
              type="text"
              name="firm_name"
              id="firm_name"
              required
              value={formData.firm_name}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="slug" className="block text-sm font-medium text-gray-700">
              Slug *
            </label>
            <input
              type="text"
              name="slug"
              id="slug"
              required
              value={formData.slug}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
            <p className="mt-1 text-xs text-gray-500">Auto-generated from firm name</p>
          </div>

          <div>
            <label htmlFor="primary_contact_email" className="block text-sm font-medium text-gray-700">
              Primary Contact Email *
            </label>
            <input
              type="email"
              name="primary_contact_email"
              id="primary_contact_email"
              required
              value={formData.primary_contact_email}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="primary_contact_phone" className="block text-sm font-medium text-gray-700">
              Primary Contact Phone
            </label>
            <input
              type="tel"
              name="primary_contact_phone"
              id="primary_contact_phone"
              value={formData.primary_contact_phone}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="primary_state" className="block text-sm font-medium text-gray-700">
              Primary State
            </label>
            <input
              type="text"
              name="primary_state"
              id="primary_state"
              value={formData.primary_state}
              onChange={handleChange}
              placeholder="e.g., CA, TX, FL"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="primary_county" className="block text-sm font-medium text-gray-700">
              Primary County
            </label>
            <input
              type="text"
              name="primary_county"
              id="primary_county"
              value={formData.primary_county}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="firm_type" className="block text-sm font-medium text-gray-700">
              Firm Type
            </label>
            <select
              name="firm_type"
              id="firm_type"
              value={formData.firm_type}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="solo">Solo Practice</option>
              <option value="small_firm">Small Firm (2-10 attorneys)</option>
              <option value="medium_firm">Medium Firm (11-50 attorneys)</option>
              <option value="large_firm">Large Firm (50+ attorneys)</option>
            </select>
          </div>

          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700">
              Initial Status
            </label>
            <select
              name="status"
              id="status"
              value={formData.status}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="onboarding">Onboarding</option>
              <option value="trial">Trial (14 days)</option>
              <option value="active">Active</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-4 pt-4 border-t border-gray-200">
          <Link
            href="/dashboard/tenants"
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create Tenant'}
          </button>
        </div>
      </form>
    </div>
  )
}

