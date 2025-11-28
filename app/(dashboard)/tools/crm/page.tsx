'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'

interface CRMProvider {
  integration_id: string
  integration_name: string
  provider_type: string
  pi_priority?: number | null
  pi_specific: boolean
  is_active: boolean
  api_config?: {
    oauth?: {
      authorization_url?: string
      client_id?: string
    }
    supports_oauth?: boolean
    supports_api_key?: boolean
  }
}

interface TenantCRMConnection {
  integration_id: string
  tenant_id: string
  integration_name: string
  provider_type: string
  is_enabled: boolean
  last_sync_at?: string
  sync_status: string
  connected_at?: string
}

export default function CRMManagementPage() {
  const searchParams = useSearchParams()
  const [providers, setProviders] = useState<CRMProvider[]>([])
  const [connections, setConnections] = useState<TenantCRMConnection[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null)
  const [showApiKeyForm, setShowApiKeyForm] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [accountId, setAccountId] = useState('')
  const [connecting, setConnecting] = useState(false)

  useEffect(() => {
    fetchProviders()
    fetchConnections()
    
    // Check for OAuth callback success/error
    const success = searchParams.get('success')
    const error = searchParams.get('error')
    if (success) {
      alert(`Successfully connected to ${searchParams.get('provider')}`)
      fetchConnections() // Refresh connections
    }
    if (error) {
      alert(`Connection failed: ${error}`)
    }
  }, [searchParams])

  async function fetchProviders() {
    try {
      const response = await fetch('/api/v1/integrations/crm/providers')
      if (!response.ok) throw new Error('Failed to fetch providers')
      const data = await response.json()
      setProviders(data.providers || [])
    } catch (error: any) {
      console.error('Error fetching CRM providers:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchConnections() {
    try {
      // Get current tenant_id from session/auth
      const tenant_id = 'current-tenant-id' // TODO: Get from auth context
      
      const response = await fetch(`/api/v1/integrations/crm/connections?tenant_id=${tenant_id}`)
      if (!response.ok) {
        // Endpoint might not exist yet, that's okay
        setConnections([])
        return
      }
      const data = await response.json()
      setConnections(data.connections || [])
    } catch (error: any) {
      console.error('Error fetching connections:', error)
      setConnections([])
    }
  }

  async function handleConnect(providerId: string) {
    const provider = providers.find(p => p.integration_id === providerId)
    if (!provider) return

    // Check if provider supports OAuth
    if (provider.api_config?.supports_oauth && provider.api_config?.oauth?.authorization_url) {
      // Initiate OAuth flow
      const tenant_id = 'current-tenant-id' // TODO: Get from auth context
      window.location.href = `/api/v1/integrations/crm/oauth/authorize?provider=${provider.provider_type}&tenant_id=${tenant_id}`
    } else {
      // Show API key form
      setSelectedProvider(providerId)
      setShowApiKeyForm(true)
    }
  }

  async function handleApiKeySubmit() {
    if (!selectedProvider || !apiKey) {
      alert('Please enter an API key')
      return
    }

    setConnecting(true)
    try {
      const provider = providers.find(p => p.integration_id === selectedProvider)
      const tenant_id = 'current-tenant-id' // TODO: Get from auth context

      const response = await fetch('/api/v1/integrations/crm/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id,
          integration_id: selectedProvider,
          provider_type: provider?.provider_type,
          api_key: apiKey,
          account_id: accountId || undefined,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Connection failed')
      }

      alert('Successfully connected!')
      setShowApiKeyForm(false)
      setApiKey('')
      setAccountId('')
      setSelectedProvider(null)
      fetchConnections()
    } catch (error: any) {
      alert(`Connection failed: ${error.message}`)
    } finally {
      setConnecting(false)
    }
  }

  async function handleDisconnect(integrationId: string) {
    if (!confirm('Are you sure you want to disconnect this CRM?')) return

    try {
      const tenant_id = 'current-tenant-id' // TODO: Get from auth context
      const response = await fetch('/api/v1/integrations/crm/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id,
          integration_id: integrationId,
        }),
      })

      if (!response.ok) throw new Error('Disconnect failed')

      alert('Disconnected successfully')
      fetchConnections()
    } catch (error: any) {
      alert(`Disconnect failed: ${error.message}`)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">CRM Integration</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Connect your CRM system to sync leads and bookings automatically. Premium tier required.
        </p>
      </div>

      {/* PI Firm Priority Notice */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4">
        <h2 className="text-sm font-semibold text-tv-text-primary mb-2">For Personal Injury Firms</h2>
        <p className="text-xs text-tv-text-secondary mb-3">
          Top recommended CRMs for PI firms:
        </p>
        <div className="space-y-2">
          {providers
            .filter(p => p.pi_specific)
            .sort((a, b) => (a.pi_priority || 999) - (b.pi_priority || 999))
            .map((provider) => (
              <div key={provider.integration_id} className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-tv-text-primary">
                    #{provider.pi_priority} - {provider.integration_name}
                  </span>
                  <span className="ml-2 text-[10px] text-tv-text-secondary">(PI-specific)</span>
                </div>
                <button
                  onClick={() => handleConnect(provider.integration_id)}
                  className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-1.5 text-xs font-medium text-tv-text-primary shadow-md"
                >
                  Connect
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* All CRM Providers */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Available CRM Providers</h2>
        {loading ? (
          <div className="text-center py-8 text-sm text-tv-text-secondary">Loading providers...</div>
        ) : providers.length === 0 ? (
          <div className="text-center py-8 text-sm text-tv-text-secondary">No CRM providers available</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {providers.map((provider) => (
              <div
                key={provider.integration_id}
                className="rounded-lg border border-tv-border bg-tv-bg-primary p-4"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-sm font-semibold text-tv-text-primary">{provider.integration_name}</h3>
                  {provider.pi_specific && (
                    <span className="rounded-pill bg-tv-accent-primary/10 px-2 py-1 text-[10px] font-medium text-tv-accent-primary">
                      PI
                    </span>
                  )}
                </div>
                <p className="text-xs text-tv-text-secondary mb-3">
                  {provider.provider_type.charAt(0).toUpperCase() + provider.provider_type.slice(1)} CRM
                </p>
                <button
                  onClick={() => handleConnect(provider.integration_id)}
                  className="w-full rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary transition-colors"
                >
                  Connect
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Connections */}
      {connections.length > 0 && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Active Connections</h2>
          <div className="space-y-2">
            {connections.map((connection) => (
              <div
                key={connection.integration_id}
                className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary p-3"
              >
                <div>
                  <p className="text-sm font-medium text-tv-text-primary">{connection.integration_name}</p>
                  <p className="text-xs text-tv-text-secondary">
                    Status: {connection.sync_status} • Last sync: {connection.last_sync_at ? new Date(connection.last_sync_at).toLocaleString() : 'Never'}
                  </p>
                </div>
                <button 
                  onClick={() => handleDisconnect(connection.integration_id)}
                  className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                >
                  Disconnect
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* API Key Form Modal */}
      {showApiKeyForm && selectedProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-tv-text-primary mb-4">
              Connect {providers.find(p => p.integration_id === selectedProvider)?.integration_name}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-tv-text-primary mb-1">
                  API Key *
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary"
                  placeholder="Enter your API key"
                />
              </div>
              {(providers.find(p => p.integration_id === selectedProvider)?.provider_type === 'casepeer' ||
                providers.find(p => p.integration_id === selectedProvider)?.provider_type === 'cloudlex') && (
                <div>
                  <label className="block text-sm font-medium text-tv-text-primary mb-1">
                    Account ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary"
                    placeholder="Enter account/organization ID"
                  />
                </div>
              )}
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowApiKeyForm(false)
                    setApiKey('')
                    setAccountId('')
                    setSelectedProvider(null)
                  }}
                  className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-sm font-medium text-tv-text-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApiKeySubmit}
                  disabled={connecting || !apiKey}
                  className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-sm font-medium text-tv-text-primary disabled:opacity-50"
                >
                  {connecting ? 'Connecting...' : 'Connect'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
