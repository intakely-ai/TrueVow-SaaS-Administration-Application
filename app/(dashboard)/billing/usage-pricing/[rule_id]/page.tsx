'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

interface PricingRule {
  rule_id: string
  plan_id: string
  metric_type: string
  pricing_model: string
  base_price_per_unit: number
  included_units: number
  tier_1_max?: number
  tier_1_price?: number
  tier_2_max?: number
  tier_2_price?: number
  tier_3_price?: number
  is_active: boolean
  effective_date: string
  expires_date?: string
  pricing_tiers?: {
    tier_name: string
    tier_code: string
  }
}

export default function EditPricingRulePage() {
  const params = useParams()
  const router = useRouter()
  const ruleId = params.rule_id as string
  
  const [rule, setRule] = useState<PricingRule | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    base_price_per_unit: '',
    included_units: '',
    tier_1_max: '',
    tier_1_price: '',
    tier_2_max: '',
    tier_2_price: '',
    tier_3_price: '',
    is_active: true
  })

  useEffect(() => {
    if (ruleId) {
      fetchRule()
    }
  }, [ruleId])

  async function fetchRule() {
    try {
      const response = await fetch(`/api/v1/billing/usage-pricing-rules/${ruleId}`)
      const data = await response.json()
      if (data.rule) {
        setRule(data.rule)
        setFormData({
          base_price_per_unit: data.rule.base_price_per_unit?.toString() || '',
          included_units: data.rule.included_units?.toString() || '',
          tier_1_max: data.rule.tier_1_max?.toString() || '',
          tier_1_price: data.rule.tier_1_price?.toString() || '',
          tier_2_max: data.rule.tier_2_max?.toString() || '',
          tier_2_price: data.rule.tier_2_price?.toString() || '',
          tier_3_price: data.rule.tier_3_price?.toString() || '',
          is_active: data.rule.is_active
        })
      }
    } catch (error) {
      console.error('Error fetching pricing rule:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const response = await fetch(`/api/v1/billing/usage-pricing-rules/${ruleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base_price_per_unit: parseFloat(formData.base_price_per_unit),
          included_units: parseInt(formData.included_units) || 0,
          tier_1_max: formData.tier_1_max ? parseInt(formData.tier_1_max) : null,
          tier_1_price: formData.tier_1_price ? parseFloat(formData.tier_1_price) : null,
          tier_2_max: formData.tier_2_max ? parseInt(formData.tier_2_max) : null,
          tier_2_price: formData.tier_2_price ? parseFloat(formData.tier_2_price) : null,
          tier_3_price: formData.tier_3_price ? parseFloat(formData.tier_3_price) : null,
          is_active: formData.is_active
        })
      })

      if (response.ok) {
        router.push('/billing/usage-pricing')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error saving pricing rule:', error)
      alert('Failed to save pricing rule')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-tv-accent-primary border-r-transparent"></div>
          <p className="mt-4 text-tv-text-secondary">Loading...</p>
        </div>
      </div>
    )
  }

  if (!rule) {
    return (
      <div className="text-center py-12">
        <p className="text-tv-text-secondary">Pricing rule not found</p>
        <Link href="/billing/usage-pricing" className="text-tv-accent-primary hover:underline mt-4 inline-block">
          ← Back to Pricing Rules
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/billing/usage-pricing" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Edit Pricing Rule
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            {rule.pricing_tiers?.tier_name} - {rule.metric_type.replace('_', ' ')}
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm p-6">
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-tv-text-primary mb-2">
                Base Price per Unit
              </label>
              <input
                type="number"
                step="0.0001"
                value={formData.base_price_per_unit}
                onChange={(e) => setFormData({ ...formData, base_price_per_unit: e.target.value })}
                className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-2 text-sm text-tv-text-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-tv-text-primary mb-2">
                Included Units (Free Tier)
              </label>
              <input
                type="number"
                value={formData.included_units}
                onChange={(e) => setFormData({ ...formData, included_units: e.target.value })}
                className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-2 text-sm text-tv-text-primary"
              />
            </div>
          </div>

          {rule.pricing_model === 'tiered' && (
            <div className="space-y-4 pt-4 border-t border-tv-border">
              <h3 className="text-sm font-semibold text-tv-text-primary">Tiered Pricing</h3>
              
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-tv-text-secondary mb-2">
                    Tier 1 Max Units
                  </label>
                  <input
                    type="number"
                    value={formData.tier_1_max}
                    onChange={(e) => setFormData({ ...formData, tier_1_max: e.target.value })}
                    className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-2 text-sm text-tv-text-primary"
                    placeholder="0-1000"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-tv-text-secondary mb-2">
                    Tier 1 Price
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formData.tier_1_price}
                    onChange={(e) => setFormData({ ...formData, tier_1_price: e.target.value })}
                    className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-2 text-sm text-tv-text-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-tv-text-secondary mb-2">
                    Tier 2 Max Units
                  </label>
                  <input
                    type="number"
                    value={formData.tier_2_max}
                    onChange={(e) => setFormData({ ...formData, tier_2_max: e.target.value })}
                    className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-2 text-sm text-tv-text-primary"
                    placeholder="1001-5000"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-tv-text-secondary mb-2">
                    Tier 2 Price
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formData.tier_2_price}
                    onChange={(e) => setFormData({ ...formData, tier_2_price: e.target.value })}
                    className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-2 text-sm text-tv-text-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-tv-text-secondary mb-2">
                  Tier 3 Price (5000+ units)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={formData.tier_3_price}
                  onChange={(e) => setFormData({ ...formData, tier_3_price: e.target.value })}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-2 text-sm text-tv-text-primary"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-4 border-t border-tv-border">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="rounded border-tv-border"
            />
            <label htmlFor="is_active" className="text-sm text-tv-text-primary">
              Active
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded-pill bg-tv-accent-primary px-6 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#7a3dff] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <Link
              href="/billing/usage-pricing"
              className="rounded-pill border border-tv-border bg-tv-bg-secondary px-6 py-2 text-sm font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
            >
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

