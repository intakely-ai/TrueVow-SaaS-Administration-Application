'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatDate } from '@/lib/utils/formatters'

interface FoundingMember {
  founding_member_id: string
  tenant_id: string
  membership_status: string
  application_date: string
  activation_date?: string
  is_paid_member: boolean
  has_settlement_contribution: boolean
  referral_count: number
  referral_requirement: number
  activity_requirement_met: boolean
  booking_price: number
  monthly_free_bookings: number
  intake_services_opted_in: boolean
  settle_services_opted_in: boolean
  draft_services_opted_in: boolean
  web_voice_chatbot_opted_in: boolean
  connect_services_opted_in: boolean
  custom_toggle_condition: any
  customer_notes?: string
  custom_toggle_set_by?: string
  custom_toggle_set_at?: string
  core_tenants?: {
    firm_name: string
  }
}

export default function FoundingMemberDetailPage() {
  const params = useParams()
  const router = useRouter()
  const memberId = params.id as string

  const [member, setMember] = useState<FoundingMember | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    intake_services_opted_in: true,
    settle_services_opted_in: false,
    draft_services_opted_in: false,
    web_voice_chatbot_opted_in: true,
    connect_services_opted_in: false,
    customer_notes: '',
    custom_toggle_name: '',
    custom_toggle_value: false
  })
  const [customToggles, setCustomToggles] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (memberId) {
      fetchMember()
    }
  }, [memberId])

  async function fetchMember() {
    try {
      const response = await fetch(`/api/v1/sales/founding-members/${memberId}`)
      const data = await response.json()
      if (data.founding_member) {
        setMember(data.founding_member)
        setFormData({
          intake_services_opted_in: data.founding_member.intake_services_opted_in ?? true,
          settle_services_opted_in: data.founding_member.settle_services_opted_in ?? false,
          draft_services_opted_in: data.founding_member.draft_services_opted_in ?? false,
          web_voice_chatbot_opted_in: data.founding_member.web_voice_chatbot_opted_in ?? true,
          connect_services_opted_in: data.founding_member.connect_services_opted_in ?? false,
          customer_notes: data.founding_member.customer_notes || '',
          custom_toggle_name: '',
          custom_toggle_value: false
        })
        setCustomToggles(data.founding_member.custom_toggle_condition || {})
      }
    } catch (error) {
      console.error('Error fetching founding member:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const response = await fetch(`/api/v1/sales/founding-members/${memberId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intake_services_opted_in: formData.intake_services_opted_in,
          settle_services_opted_in: formData.settle_services_opted_in,
          draft_services_opted_in: formData.draft_services_opted_in,
          web_voice_chatbot_opted_in: formData.web_voice_chatbot_opted_in,
          connect_services_opted_in: formData.connect_services_opted_in,
          customer_notes: formData.customer_notes,
          custom_toggle_condition: customToggles
        })
      })

      if (response.ok) {
        fetchMember()
        alert('Changes saved successfully')
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error saving:', error)
      alert('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  function addCustomToggle() {
    if (formData.custom_toggle_name.trim()) {
      setCustomToggles({
        ...customToggles,
        [formData.custom_toggle_name]: formData.custom_toggle_value
      })
      setFormData({
        ...formData,
        custom_toggle_name: '',
        custom_toggle_value: false
      })
    }
  }

  function removeCustomToggle(toggleName: string) {
    const newToggles = { ...customToggles }
    delete newToggles[toggleName]
    setCustomToggles(newToggles)
  }

  function updateCustomToggle(toggleName: string, value: boolean) {
    setCustomToggles({
      ...customToggles,
      [toggleName]: value
    })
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

  if (!member) {
    return (
      <div className="text-center py-12">
        <p className="text-tv-text-secondary">Founding Member not found</p>
        <Link href="/sales/founding-members" className="text-tv-accent-primary hover:underline mt-4 inline-block">
          ← Back to Founding Members
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/sales/founding-members" className="text-tv-text-secondary hover:text-tv-text-primary">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            {member.core_tenants?.firm_name || 'Founding Member'}
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Status: {member.membership_status} • Applied: {formatDate(member.application_date)}
          </p>
        </div>
      </div>

      {/* Service Opt-Ins */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Service Opt-Ins</h2>
        <p className="text-xs text-tv-text-secondary mb-4">
          Services the law firm opted in/out during application submission
        </p>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-tv-text-primary">Intake Services</label>
              <p className="text-xs text-tv-text-secondary">24/7 phone intake and webchat</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.intake_services_opted_in}
                onChange={(e) => setFormData({ ...formData, intake_services_opted_in: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-tv-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tv-accent-primary"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-tv-text-primary">Settle Services</label>
              <p className="text-xs text-tv-text-secondary">Settlement negotiation and management</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.settle_services_opted_in}
                onChange={(e) => setFormData({ ...formData, settle_services_opted_in: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-tv-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tv-accent-primary"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-tv-text-primary">Draft Services</label>
              <p className="text-xs text-tv-text-secondary">Document drafting and generation</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.draft_services_opted_in}
                onChange={(e) => setFormData({ ...formData, draft_services_opted_in: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-tv-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tv-accent-primary"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-tv-text-primary">Web Voice Chatbot</label>
              <p className="text-xs text-tv-text-secondary">24/7 voice-enabled website chatbot</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.web_voice_chatbot_opted_in}
                onChange={(e) => setFormData({ ...formData, web_voice_chatbot_opted_in: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-tv-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tv-accent-primary"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-tv-text-primary">Connect Services</label>
              <p className="text-xs text-tv-text-secondary">Connect and integration services (future feature)</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.connect_services_opted_in}
                onChange={(e) => setFormData({ ...formData, connect_services_opted_in: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-tv-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tv-accent-primary"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Custom Toggle Conditions */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Custom Toggle Conditions</h2>
        <p className="text-xs text-tv-text-secondary mb-4">
          Additional toggle conditions set by TrueVow team or success manager
        </p>

        {/* Add New Toggle */}
        <div className="mb-4 p-4 border border-tv-border rounded-lg bg-tv-bg-primary">
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-tv-text-secondary mb-1">
                Toggle Name
              </label>
              <input
                type="text"
                value={formData.custom_toggle_name}
                onChange={(e) => setFormData({ ...formData, custom_toggle_name: e.target.value })}
                placeholder="e.g., premium_support, beta_features"
                className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-tv-text-secondary">Enabled</label>
              <input
                type="checkbox"
                checked={formData.custom_toggle_value}
                onChange={(e) => setFormData({ ...formData, custom_toggle_value: e.target.checked })}
                className="rounded border-tv-border"
              />
            </div>
            <button
              onClick={addCustomToggle}
              className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white hover:bg-[#7a3dff]"
            >
              Add
            </button>
          </div>
        </div>

        {/* Existing Custom Toggles */}
        {Object.keys(customToggles).length > 0 ? (
          <div className="space-y-2">
            {Object.entries(customToggles).map(([name, value]) => (
              <div key={name} className="flex items-center justify-between p-3 border border-tv-border rounded-lg bg-tv-bg-primary">
                <div className="flex items-center gap-3">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={value}
                      onChange={(e) => updateCustomToggle(name, e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-tv-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tv-accent-primary"></div>
                  </label>
                  <span className="text-sm font-medium text-tv-text-primary">{name}</span>
                </div>
                <button
                  onClick={() => removeCustomToggle(name)}
                  className="text-xs text-tv-accent-danger hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-tv-text-secondary text-center py-4">
            No custom toggle conditions set
          </p>
        )}
      </div>

      {/* Customer Notes */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Customer Notes</h2>
        <p className="text-xs text-tv-text-secondary mb-4">
          Remember particular things about this law firm customer
        </p>
        <textarea
          value={formData.customer_notes}
          onChange={(e) => setFormData({ ...formData, customer_notes: e.target.value })}
          placeholder="Add notes about this customer (special requirements, preferences, important dates, etc.)"
          rows={6}
          className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-sm text-tv-text-primary placeholder:text-tv-text-secondary"
        />
      </div>

      {/* Eligibility Status */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Eligibility Status</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-center justify-between p-3 border border-tv-border rounded-lg">
            <span className="text-sm text-tv-text-secondary">Paid Member</span>
            <span className={`text-sm font-semibold ${member.is_paid_member ? 'text-tv-accent-secondary' : 'text-tv-accent-warning'}`}>
              {member.is_paid_member ? '✓ Yes' : '✗ No'}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 border border-tv-border rounded-lg">
            <span className="text-sm text-tv-text-secondary">Settlement Contribution</span>
            <span className={`text-sm font-semibold ${member.has_settlement_contribution ? 'text-tv-accent-secondary' : 'text-tv-accent-warning'}`}>
              {member.has_settlement_contribution ? '✓ Yes' : '✗ No'}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 border border-tv-border rounded-lg">
            <span className="text-sm text-tv-text-secondary">Referrals</span>
            <span className="text-sm font-semibold text-tv-text-primary">
              {member.referral_count} / {member.referral_requirement}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 border border-tv-border rounded-lg">
            <span className="text-sm text-tv-text-secondary">Activity Requirement</span>
            <span className={`text-sm font-semibold ${member.activity_requirement_met ? 'text-tv-accent-secondary' : 'text-tv-accent-warning'}`}>
              {member.activity_requirement_met ? '✓ Met' : '✗ Not Met'}
            </span>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-pill bg-tv-accent-primary px-6 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#7a3dff] disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
        <Link
          href="/sales/founding-members"
          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-6 py-2 text-sm font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
        >
          Cancel
        </Link>
      </div>
    </div>
  )
}

