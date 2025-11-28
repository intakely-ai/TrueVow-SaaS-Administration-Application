'use client'

import { useState, useEffect } from 'react'
import { X, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'

interface CRMIntegration {
  connection_id?: string
  tenant_id: string
  provider_type: string
  api_key?: string
  api_secret?: string
  configuration?: any
  is_enabled?: boolean
}

interface CRMIntegrationEditorProps {
  integration?: CRMIntegration | null
  onClose: () => void
  onSave: () => void
}

const CRM_PROVIDERS = [
  { value: 'clio', label: 'Clio' },
  { value: 'casepeer', label: 'CASEpeer' },
  { value: 'filevine', label: 'FileVine' },
  { value: 'mycase', label: 'MyCase' },
  { value: 'cloudlex', label: 'CloudLex' },
]

export default function CRMIntegrationEditor({ integration, onClose, onSave }: CRMIntegrationEditorProps) {
  const [tenantId, setTenantId] = useState(integration?.tenant_id || '')
  const [providerType, setProviderType] = useState(integration?.provider_type || 'clio')
  const [apiKey, setApiKey] = useState(integration?.api_key || '')
  const [apiSecret, setApiSecret] = useState(integration?.api_secret || '')
  const [isEnabled, setIsEnabled] = useState(integration?.is_enabled !== false)
  const [tenants, setTenants] = useState<any[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchTenants()
  }, [])

  async function fetchTenants() {
    try {
      const response = await fetch('/api/v1/tenants')
      if (response.ok) {
        const data = await response.json()
        setTenants(data.tenants || [])
      }
    } catch (error) {
      console.error('Error fetching tenants:', error)
    }
  }

  async function handleSave() {
    if (!tenantId || !providerType) {
      alert('Tenant and Provider are required')
      return
    }

    setSaving(true)
    try {
      const url = integration?.connection_id
        ? `/api/v1/integrations/crm/${integration.connection_id}`
        : '/api/v1/integrations/crm'

      const method = integration?.connection_id ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tenantId,
          provider_type: providerType,
          api_key: apiKey || undefined,
          api_secret: apiSecret || undefined,
          configuration: {},
          is_enabled: isEnabled,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save integration')
      }

      onSave()
    } catch (error: any) {
      console.error('Error saving integration:', error)
      alert('Failed to save integration: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-tv-bg-primary rounded-lg border border-tv-border w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-tv-border">
          <h2 className="text-lg font-semibold text-tv-text-primary">
            {integration ? 'Edit CRM Integration' : 'Configure CRM Integration'}
          </h2>
          <button onClick={onClose} className="text-tv-text-secondary hover:text-tv-text-primary">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="tenant_id" className="text-tv-text-secondary">Law Firm / Tenant</Label>
              <Select value={tenantId} onValueChange={setTenantId}>
                <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                  <SelectValue placeholder="Select tenant" />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  {tenants.map((tenant) => (
                    <SelectItem key={tenant.tenant_id} value={tenant.tenant_id}>
                      {tenant.firm_name || tenant.tenant_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="provider_type" className="text-tv-text-secondary">CRM Provider *</Label>
              <Select value={providerType} onValueChange={setProviderType}>
                <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  {CRM_PROVIDERS.map((provider) => (
                    <SelectItem key={provider.value} value={provider.value}>
                      {provider.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="api_key" className="text-tv-text-secondary">API Key / OAuth Token</Label>
              <Input
                id="api_key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="Enter API key or OAuth token"
              />
            </div>

            <div>
              <Label htmlFor="api_secret" className="text-tv-text-secondary">API Secret (Optional)</Label>
              <Input
                id="api_secret"
                type="password"
                value={apiSecret}
                onChange={(e) => setApiSecret(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="Enter API secret if required"
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="is_enabled"
                checked={isEnabled}
                onCheckedChange={(checked) => setIsEnabled(!!checked)}
              />
              <Label htmlFor="is_enabled" className="text-tv-text-secondary">Enable integration</Label>
            </div>

            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-sm text-tv-text-secondary">
              <p className="font-medium mb-1">Note:</p>
              <p>This integration will sync leads and bookings from the Tenant App to the configured CRM system. The actual sync operations are handled by the Tenant App.</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-tv-border">
          <Button variant="ghost" onClick={onClose} className="text-tv-text-secondary hover:text-tv-text-primary">
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !tenantId || !providerType}
            className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
          >
            {saving ? 'Saving...' : 'Save Integration'}
          </Button>
        </div>
      </div>
    </div>
  )
}

