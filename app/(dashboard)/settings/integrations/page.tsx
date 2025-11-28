'use client'

import { useState, useEffect } from 'react'

interface Integration {
  id: string
  name: string
  type: 'email' | 'crm' | 'calendar' | 'payment' | 'other'
  provider: string
  status: 'connected' | 'disconnected' | 'error'
  connected_at?: string
  last_sync_at?: string
}

const AVAILABLE_INTEGRATIONS = [
  { id: 'sendgrid', name: 'SendGrid', type: 'email', provider: 'SendGrid' },
  { id: 'stripe', name: 'Stripe', type: 'payment', provider: 'Stripe' },
  { id: 'google_calendar', name: 'Google Calendar', type: 'calendar', provider: 'Google' },
  { id: 'office365', name: 'Office 365', type: 'calendar', provider: 'Microsoft' },
  { id: 'clio', name: 'Clio', type: 'crm', provider: 'Clio' },
  { id: 'mycase', name: 'MyCase', type: 'crm', provider: 'MyCase' },
  { id: 'casepeer', name: 'CASEpeer', type: 'crm', provider: 'CASEpeer' },
  { id: 'cloudlex', name: 'CloudLex', type: 'crm', provider: 'CloudLex' },
  { id: 'filevine', name: 'Filevine', type: 'crm', provider: 'Filevine' },
]

export default function IntegrationsSettingsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchIntegrations()
  }, [])

  async function fetchIntegrations() {
    try {
      setLoading(true)
      // TODO: Replace with actual API call
      const response = await fetch('/api/v1/integrations')
      if (response.ok) {
        const data = await response.json()
        setIntegrations(data.integrations || [])
      } else {
        // Mock data for now
        setIntegrations([
          {
            id: 'sendgrid',
            name: 'SendGrid',
            type: 'email',
            provider: 'SendGrid',
            status: 'connected',
            connected_at: '2025-01-15T10:00:00Z',
            last_sync_at: '2025-01-19T14:30:00Z',
          },
          {
            id: 'stripe',
            name: 'Stripe',
            type: 'payment',
            provider: 'Stripe',
            status: 'connected',
            connected_at: '2025-01-10T09:00:00Z',
            last_sync_at: '2025-01-19T15:00:00Z',
          },
        ])
      }
    } catch (error: any) {
      console.error('Error fetching integrations:', error)
      setIntegrations([])
    } finally {
      setLoading(false)
    }
  }

  async function handleConnect(integrationId: string) {
    try {
      // TODO: Implement OAuth flow or API key connection
      alert(`Connecting ${integrationId}...`)
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  async function handleDisconnect(integrationId: string) {
    if (!confirm(`Are you sure you want to disconnect ${integrationId}?`)) return

    try {
      // TODO: Implement disconnect API call
      alert(`Disconnecting ${integrationId}...`)
      fetchIntegrations()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
        return 'bg-emerald-500/10 text-emerald-300'
      case 'error':
        return 'bg-tv-accent-danger/10 text-tv-accent-danger'
      default:
        return 'bg-tv-bg-primary text-tv-text-secondary'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'email':
        return '📧'
      case 'crm':
        return '🔗'
      case 'calendar':
        return '📅'
      case 'payment':
        return '💳'
      default:
        return '🔌'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading integrations...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Integrations</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Connect third-party services to extend TrueVow functionality.
        </p>
      </div>

      {/* Connected Integrations */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Connected Integrations</h2>
        {integrations.length === 0 ? (
          <p className="text-sm text-tv-text-secondary">No integrations connected yet.</p>
        ) : (
          <div className="space-y-3">
            {integrations.map((integration) => (
              <div
                key={integration.id}
                className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{getTypeIcon(integration.type)}</span>
                  <div>
                    <div className="text-sm font-medium text-tv-text-primary">{integration.name}</div>
                    <div className="text-xs text-tv-text-secondary">{integration.provider}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${getStatusColor(integration.status)}`}>
                    {integration.status}
                  </span>
                  {integration.last_sync_at && (
                    <span className="text-xs text-tv-text-secondary">
                      Last sync: {new Date(integration.last_sync_at).toLocaleString()}
                    </span>
                  )}
                  <button
                    onClick={() => handleDisconnect(integration.id)}
                    className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Available Integrations */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Available Integrations</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {AVAILABLE_INTEGRATIONS.filter(
            (available) => !integrations.find((i) => i.id === available.id)
          ).map((integration) => (
            <div
              key={integration.id}
              className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary p-4"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{getTypeIcon(integration.type)}</span>
                <div>
                  <div className="text-sm font-medium text-tv-text-primary">{integration.name}</div>
                  <div className="text-xs text-tv-text-secondary">{integration.provider}</div>
                </div>
              </div>
              <button
                onClick={() => handleConnect(integration.id)}
                className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-1.5 text-xs font-medium text-tv-text-primary shadow-md"
              >
                Connect
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}


