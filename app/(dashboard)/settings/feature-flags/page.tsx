'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface FeatureFlag {
  flag_id: string
  flag_key: string
  flag_name: string
  flag_description?: string
  is_enabled_globally: boolean
  enabled_for_tiers: string[]
  enabled_for_tenants: string[]
  rollout_percentage: number
  is_active: boolean
}

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([])
  const [loading, setLoading] = useState(true)
  const [editingFlag, setEditingFlag] = useState<FeatureFlag | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    fetchFlags()
  }, [])

  async function fetchFlags() {
    try {
      setLoading(true)
      const response = await fetch('/api/v1/feature-flags')
      if (!response.ok) throw new Error('Failed to fetch feature flags')
      const data = await response.json()
      setFlags(data.flags || [])
    } catch (error: any) {
      console.error('Error fetching feature flags:', error)
      alert(`Error: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function handleToggleGlobal(flag: FeatureFlag) {
    try {
      const response = await fetch(`/api/v1/feature-flags/${flag.flag_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_enabled_globally: !flag.is_enabled_globally,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update flag')
      }

      fetchFlags()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  async function handleUpdateRollout(flag: FeatureFlag, percentage: number) {
    try {
      const response = await fetch(`/api/v1/feature-flags/${flag.flag_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rollout_percentage: percentage,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update flag')
      }

      fetchFlags()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading feature flags...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Feature Flags</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage gradual rollouts and feature access control
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
        >
          + Create Flag
        </button>
      </div>

      <div className="space-y-3">
        {flags.length === 0 ? (
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-8 text-center">
            <p className="text-sm text-tv-text-secondary">No feature flags found</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
            >
              Create Your First Flag
            </button>
          </div>
        ) : (
          flags.map((flag) => (
            <div
              key={flag.flag_id}
              className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-tv-text-primary">{flag.flag_name}</h3>
                    <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-bg-primary text-tv-text-secondary">
                      {flag.flag_key}
                    </span>
                    {!flag.is_active && (
                      <span className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-red-500/10 text-red-300">
                        Inactive
                      </span>
                    )}
                  </div>
                  {flag.flag_description && (
                    <p className="mt-1 text-sm text-tv-text-secondary">{flag.flag_description}</p>
                  )}

                  <div className="mt-4 space-y-2">
                    {/* Global Toggle */}
                    <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
                      <div>
                        <p className="text-sm font-medium text-tv-text-primary">Global Enable</p>
                        <p className="text-xs text-tv-text-secondary">Enable for all tenants</p>
                      </div>
                      <button
                        onClick={() => handleToggleGlobal(flag)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          flag.is_enabled_globally ? 'bg-emerald-500/20' : 'bg-tv-bg-primary'
                        }`}
                      >
                        <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                          flag.is_enabled_globally ? 'translate-x-6 bg-emerald-300' : 'translate-x-1 bg-tv-text-secondary'
                        }`} />
                      </button>
                    </div>

                    {/* Rollout Percentage */}
                    <div className="rounded-md border border-tv-border bg-tv-bg-primary p-3">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-tv-text-primary">Rollout Percentage</p>
                        <span className="text-sm font-medium text-tv-text-primary">{flag.rollout_percentage}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={flag.rollout_percentage}
                        onChange={(e) => handleUpdateRollout(flag, parseInt(e.target.value))}
                        className="w-full h-2 rounded-full bg-tv-bg-secondary appearance-none cursor-pointer"
                      />
                      <p className="mt-1 text-xs text-tv-text-secondary">
                        Gradual rollout: {flag.rollout_percentage}% of eligible tenants
                      </p>
                    </div>

                    {/* Enabled For Tiers */}
                    {flag.enabled_for_tiers && flag.enabled_for_tiers.length > 0 && (
                      <div className="rounded-md border border-tv-border bg-tv-bg-primary p-3">
                        <p className="text-sm font-medium text-tv-text-primary mb-2">Enabled For Tiers</p>
                        <div className="flex flex-wrap gap-2">
                          {flag.enabled_for_tiers.map((tier) => (
                            <span
                              key={tier}
                              className="inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold bg-tv-accent-primary/10 text-tv-accent-primary"
                            >
                              {tier}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Enabled For Tenants */}
                    {flag.enabled_for_tenants && flag.enabled_for_tenants.length > 0 && (
                      <div className="rounded-md border border-tv-border bg-tv-bg-primary p-3">
                        <p className="text-sm font-medium text-tv-text-primary mb-2">Enabled For Tenants</p>
                        <p className="text-xs text-tv-text-secondary">
                          {flag.enabled_for_tenants.length} tenant(s) specifically enabled
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="ml-4">
                  <button
                    onClick={() => setEditingFlag(flag)}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

