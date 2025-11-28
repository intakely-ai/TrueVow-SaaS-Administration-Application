'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, CheckCircle, XCircle, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { Permissions, Roles, hasPermission } from '@/lib/rbac'
import CRMIntegrationEditor from '@/components/integrations/CRMIntegrationEditor'

interface CRMIntegration {
  connection_id: string
  tenant_id: string
  integration_id: string
  integration_type: string
  is_enabled: boolean
  configuration?: any
  integration_catalog?: {
    integration_name: string
    integration_code: string
    provider_type: string
  }
  tenant?: {
    firm_name: string
  }
}

function CRMIntegrationsContent() {
  const { user, loading: userLoading } = useAuth()
  const [integrations, setIntegrations] = useState<CRMIntegration[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditor, setShowEditor] = useState(false)
  const [editingIntegration, setEditingIntegration] = useState<CRMIntegration | null>(null)
  const [canManage, setCanManage] = useState(false)
  const [selectedTenant, setSelectedTenant] = useState<string>('')

  useEffect(() => {
    if (!userLoading && user) {
      checkPermissions()
      fetchIntegrations()
    }
  }, [user, userLoading, selectedTenant])

  async function checkPermissions() {
    if (user) {
      const permission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
      setCanManage(permission)
    }
  }

  async function fetchIntegrations() {
    setLoading(true)
    try {
      const url = selectedTenant
        ? `/api/v1/integrations/crm?tenant_id=${selectedTenant}`
        : '/api/v1/integrations/crm'
      const response = await fetch(url)
      if (!response.ok) {
        if (response.status === 403) {
          setIntegrations([])
          return
        }
        throw new Error('Failed to fetch integrations')
      }
      const data = await response.json()
      setIntegrations(data.integrations || [])
    } catch (error) {
      console.error('Error fetching CRM integrations:', error)
      setIntegrations([])
    } finally {
      setLoading(false)
    }
  }

  function handleCreate() {
    setEditingIntegration(null)
    setShowEditor(true)
  }

  function handleEdit(integration: CRMIntegration) {
    setEditingIntegration(integration)
    setShowEditor(true)
  }

  function handleClose() {
    setShowEditor(false)
    setEditingIntegration(null)
    fetchIntegrations()
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading CRM integrations...</p>
      </div>
    )
  }

  if (showEditor) {
    return <CRMIntegrationEditor integration={editingIntegration} onClose={handleClose} onSave={handleClose} />
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-tv-text-primary">CRM Integrations</h1>
          <p className="text-sm text-tv-text-secondary mt-1">Manage CRM connections for law firms (Clio, CasePeer, FileVine, MyCase, CloudLex)</p>
        </div>
        {canManage && (
          <Button onClick={handleCreate} className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
            <Plus className="h-4 w-4 mr-2" /> New Integration
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrations.length === 0 ? (
          <Card className="col-span-full bg-tv-bg-secondary border-tv-border">
            <CardContent className="p-12 text-center">
              <Settings className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
              <p className="text-tv-text-secondary mb-2">No CRM integrations configured</p>
              {canManage && (
                <Button onClick={handleCreate} className="mt-4 bg-tv-accent-primary hover:bg-tv-accent-primary/90">
                  Configure First Integration
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          integrations.map((integration) => (
            <Card key={integration.connection_id} className="bg-tv-bg-secondary border-tv-border">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-tv-text-primary">
                    {integration.integration_catalog?.integration_name || 'Unknown CRM'}
                  </CardTitle>
                  {integration.is_enabled ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                </div>
                {integration.tenant && (
                  <p className="text-sm text-tv-text-secondary mt-1">{integration.tenant.firm_name}</p>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-tv-text-secondary">Provider:</span>
                    <span className="font-medium text-tv-text-primary capitalize">
                      {integration.integration_catalog?.provider_type || integration.integration_type}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-tv-text-secondary">Status:</span>
                    <span className={`font-medium ${integration.is_enabled ? 'text-green-500' : 'text-red-500'}`}>
                      {integration.is_enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  {canManage && (
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(integration)}
                        className="flex-1 border-tv-border text-tv-text-secondary hover:bg-tv-bg-primary"
                      >
                        <Edit className="h-3 w-3 mr-1" /> Edit
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default function CRMIntegrationsPage() {
  const allowedRoles = [Roles.SUPER_ADMIN, Roles.ADMIN]
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <CRMIntegrationsContent />
    </AuthGuard>
  )
}

