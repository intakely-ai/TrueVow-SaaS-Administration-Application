'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface HelpScoutConfig {
  status: 'configured' | 'not_configured' | 'error'
  isEnabled: boolean
  appId?: string
  apiKey?: string
  lastSyncAt?: string
  syncStatus?: 'idle' | 'syncing' | 'success' | 'failed' | 'paused'
  errorMessage?: string
}

export default function HelpScoutIntegrationPage() {
  // TODO: Get tenant_id from context/auth
  const [tenantId] = useState<string>('current-tenant-id')
  const [showApiKey, setShowApiKey] = useState(false)
  const [config, setConfig] = useState<HelpScoutConfig>({
    status: 'not_configured',
    isEnabled: false,
  })
  const [formData, setFormData] = useState({
    app_id: '',
    api_key: '',
    is_enabled: false,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)

  // Fetch HelpScout configuration
  useEffect(() => {
    async function fetchConfig() {
      try {
        setLoading(true)
        const response = await fetch(`/api/v1/integrations/helpscout?tenant_id=${tenantId}`)
        if (!response.ok) throw new Error('Failed to fetch HelpScout config')
        const data = await response.json()
        setConfig(data)
        setFormData({
          app_id: data.appId || '',
          api_key: '',
          is_enabled: data.isEnabled || false,
        })
      } catch (error: any) {
        console.error('Error fetching HelpScout config:', error)
      } finally {
        setLoading(false)
      }
    }

    if (tenantId && tenantId !== 'current-tenant-id') {
      fetchConfig()
    } else {
      setLoading(false)
    }
  }, [tenantId])

  // Save configuration
  async function handleSave() {
    try {
      setSaving(true)
      const response = await fetch('/api/v1/integrations/helpscout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tenantId,
          app_id: formData.app_id,
          api_key: formData.api_key,
          is_enabled: formData.is_enabled,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save configuration')
      }

      const data = await response.json()
      setConfig(prev => ({ ...prev, status: 'configured', isEnabled: formData.is_enabled }))
      console.log('HelpScout configuration saved successfully')
    } catch (error: any) {
      console.error('Error saving HelpScout config:', error)
      alert('Failed to save configuration: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  // Sync tickets
  async function handleSync() {
    try {
      setSyncing(true)
      const response = await fetch('/api/v1/integrations/helpscout/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenant_id: tenantId }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Sync failed')
      }

      const data = await response.json()
      setConfig(prev => ({
        ...prev,
        lastSyncAt: data.lastSyncAt,
        syncStatus: data.success ? 'success' : 'failed',
      }))
      alert(`Sync ${data.success ? 'completed' : 'failed'}. Synced ${data.syncedCount} tickets.`)
    } catch (error: any) {
      console.error('Error syncing HelpScout:', error)
      alert('Sync failed: ' + error.message)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/tools" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Tools
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">HelpScout Integration</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">HelpScout Integration</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Connect HelpScout to sync support tickets and conversations into the SaaS Admin platform.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleSync}
            disabled={syncing || loading || !config.isEnabled}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : 'Sync Tickets'}
          </button>
        </div>
      </div>

      {/* Configuration */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">HelpScout Configuration</h2>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">App ID</label>
            <input
              type="text"
              value={formData.app_id}
              onChange={(e) => setFormData(prev => ({ ...prev, app_id: e.target.value }))}
              placeholder="Enter HelpScout App ID"
              className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-tv-text-secondary">
              Found in HelpScout → Settings → Apps → Your App
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">API Key</label>
            <div className="flex gap-2">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={formData.api_key}
                onChange={(e) => setFormData(prev => ({ ...prev, api_key: e.target.value }))}
                placeholder="Enter HelpScout API Key"
                className="flex-1 rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
              />
              <button
                onClick={() => setShowApiKey(!showApiKey)}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                {showApiKey ? 'Hide' : 'Show'}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-tv-text-secondary">
              Generate in HelpScout → Settings → API Keys
            </p>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary p-4">
            <div>
              <h3 className="text-sm font-semibold text-tv-text-primary">Enable Integration</h3>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                When enabled, tickets will sync automatically from HelpScout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, is_enabled: !prev.is_enabled }))}
              className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                formData.is_enabled ? 'bg-tv-accent-secondary' : 'bg-tv-border'
              }`}
            >
              <div className={`h-4 w-4 rounded-full bg-tv-bg-primary transition-transform ${
                formData.is_enabled ? 'translate-x-4' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {config.lastSyncAt && (
            <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-tv-text-primary">Last Sync</p>
                  <p className="text-[11px] text-tv-text-secondary">
                    {new Date(config.lastSyncAt).toLocaleString()}
                  </p>
                </div>
                {config.syncStatus === 'success' ? (
                  <span className="inline-flex rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] font-semibold text-emerald-300">
                    Success
                  </span>
                ) : config.syncStatus === 'failed' ? (
                  <span className="inline-flex rounded-pill bg-red-500/10 px-2 py-[2px] text-[10px] font-semibold text-red-300">
                    Failed
                  </span>
                ) : null}
              </div>
            </div>
          )}

          {config.errorMessage && (
            <div className="rounded-lg border border-tv-border bg-red-500/10 p-3">
              <p className="text-xs font-medium text-red-300">Error</p>
              <p className="mt-1 text-[11px] text-red-200">{config.errorMessage}</p>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      </div>

      {/* Documentation */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">Setup Instructions</h2>
        <div className="space-y-3 text-xs text-tv-text-secondary">
          <div>
            <h3 className="mb-1 font-semibold text-tv-text-primary">1. Create HelpScout App</h3>
            <p className="text-[11px]">
              Go to HelpScout → Settings → Apps → Create App. Note the App ID.
            </p>
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-tv-text-primary">2. Generate API Key</h3>
            <p className="text-[11px]">
              In HelpScout → Settings → API Keys, create a new API key with read permissions for conversations.
            </p>
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-tv-text-primary">3. Configure Webhook (Optional)</h3>
            <p className="text-[11px]">
              Set up a webhook in HelpScout to receive real-time ticket updates. Webhook URL: <code className="rounded bg-tv-bg-primary px-1 py-0.5 text-[10px]">https://admin.truevow.com/api/v1/webhooks/helpscout</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

