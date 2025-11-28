'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'

interface VoiceAISettings {
  voice_selection: 'benjamin' | 'carmelo'
  vad_sensitivity: number  // 0-100
  voice_pipeline_params: {
    sample_rate?: number
    buffer_size?: number
    silence_threshold?: number
  }
  llm_enabled: boolean  // Always false, non-interactive
}

export default function VoiceAISettingsPage() {
  const searchParams = useSearchParams()
  const tenantId = searchParams.get('tenant_id')
  const [settings, setSettings] = useState<VoiceAISettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (tenantId) {
      fetchSettings()
    } else {
      setLoading(false)
    }
  }, [tenantId])

  async function fetchSettings() {
    if (!tenantId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/settings/voice-ai`)
      if (!response.ok) throw new Error('Failed to fetch settings')
      const data = await response.json()
      setSettings(data.settings)
    } catch (error: any) {
      console.error('Error fetching voice/AI settings:', error)
      // Set defaults
      setSettings({
        voice_selection: 'benjamin',
        vad_sensitivity: 50,
        voice_pipeline_params: {},
        llm_enabled: false,
      })
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!tenantId || !settings) return

    try {
      setSaving(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/settings/voice-ai`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to save settings')
      }

      alert('Settings saved successfully!')
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading settings...</p>
      </div>
    )
  }

  if (!tenantId) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Please select a tenant to configure voice & AI settings</p>
        <a href="/tenants" className="mt-4 text-sm text-tv-accent-primary hover:underline">
          Go to Tenants →
        </a>
      </div>
    )
  }

  if (!settings) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Settings not found</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Voice & AI Settings</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Configure voice selection, VAD sensitivity, and voice pipeline parameters.
        </p>
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        {/* Voice Selection */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Voice Selection</h2>
          <div className="space-y-3">
            <label className="flex items-center gap-3 rounded-md border border-tv-border bg-tv-bg-primary p-4 cursor-pointer hover:bg-tv-bg-secondary transition-colors">
              <input
                type="radio"
                name="voice"
                value="benjamin"
                checked={settings.voice_selection === 'benjamin'}
                onChange={(e) => setSettings({ ...settings, voice_selection: e.target.value as 'benjamin' | 'carmelo' })}
                className="h-4 w-4 text-tv-accent-primary focus:ring-tv-accent-primary"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-tv-text-primary">Benjamin</p>
                <p className="text-xs text-tv-text-secondary mt-1">Standard English voice</p>
              </div>
            </label>
            <label className="flex items-center gap-3 rounded-md border border-tv-border bg-tv-bg-primary p-4 cursor-pointer hover:bg-tv-bg-secondary transition-colors">
              <input
                type="radio"
                name="voice"
                value="carmelo"
                checked={settings.voice_selection === 'carmelo'}
                onChange={(e) => setSettings({ ...settings, voice_selection: e.target.value as 'benjamin' | 'carmelo' })}
                className="h-4 w-4 text-tv-accent-primary focus:ring-tv-accent-primary"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-tv-text-primary">Carmelo</p>
                <p className="text-xs text-tv-text-secondary mt-1">Bilingual voice (English/Spanish)</p>
              </div>
            </label>
          </div>
        </div>

        {/* VAD Sensitivity */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">VAD (Voice Activity Detection) Sensitivity</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-tv-text-secondary">Sensitivity Level</span>
              <span className="text-sm font-medium text-tv-text-primary">{settings.vad_sensitivity}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={settings.vad_sensitivity}
              onChange={(e) => setSettings({ ...settings, vad_sensitivity: parseInt(e.target.value) })}
              className="w-full h-2 rounded-full bg-tv-bg-secondary appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-tv-text-secondary">
              <span>Less Sensitive</span>
              <span>More Sensitive</span>
            </div>
            <p className="text-xs text-tv-text-secondary mt-2">
              Adjusts how sensitive the system is to detecting speech vs. silence. Higher values detect speech more aggressively.
            </p>
          </div>
        </div>

        {/* Voice Pipeline Parameters */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Voice Pipeline Parameters</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-tv-text-primary">Sample Rate (Hz)</label>
              <input
                type="number"
                value={settings.voice_pipeline_params.sample_rate || 16000}
                onChange={(e) => setSettings({
                  ...settings,
                  voice_pipeline_params: {
                    ...settings.voice_pipeline_params,
                    sample_rate: parseInt(e.target.value) || undefined,
                  },
                })}
                className="mt-1 w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                placeholder="16000"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-tv-text-primary">Buffer Size</label>
              <input
                type="number"
                value={settings.voice_pipeline_params.buffer_size || 4096}
                onChange={(e) => setSettings({
                  ...settings,
                  voice_pipeline_params: {
                    ...settings.voice_pipeline_params,
                    buffer_size: parseInt(e.target.value) || undefined,
                  },
                })}
                className="mt-1 w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                placeholder="4096"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-tv-text-primary">Silence Threshold</label>
              <input
                type="number"
                value={settings.voice_pipeline_params.silence_threshold || 0.01}
                onChange={(e) => setSettings({
                  ...settings,
                  voice_pipeline_params: {
                    ...settings.voice_pipeline_params,
                    silence_threshold: parseFloat(e.target.value) || undefined,
                  },
                })}
                step="0.01"
                className="mt-1 w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                placeholder="0.01"
              />
            </div>
          </div>
        </div>

        {/* LLM Toggle (Disabled, Non-Interactive) */}
        <div className="rounded-md border border-tv-border bg-tv-bg-primary p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-tv-text-primary">LLM (Large Language Model)</h3>
              <p className="text-xs text-tv-text-secondary mt-1">
                LLM disabled for Bar compliance. TrueVow uses deterministic FSM only.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-tv-text-secondary">Disabled</span>
              <button
                disabled
                className="relative inline-flex h-6 w-11 items-center rounded-full bg-tv-bg-secondary cursor-not-allowed opacity-50"
              >
                <span className="inline-block h-4 w-4 translate-x-1 transform rounded-full bg-tv-text-secondary transition" />
              </button>
            </div>
          </div>
          <div className="mt-3 rounded-md bg-tv-accent-warning/10 p-3">
            <p className="text-xs text-tv-text-secondary">
              <span className="font-medium">Compliance Note:</span> TrueVow's architecture uses deterministic Finite State Machines (FSM) for all legal intake decisions. LLMs are not used in the decision path to ensure Bar compliance and provable privacy.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  )
}

