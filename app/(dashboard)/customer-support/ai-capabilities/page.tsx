'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Settings, Brain, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { Permissions, Roles, hasPermission } from '@/lib/rbac'
import AICapabilityEditor from '@/components/support/AICapabilityEditor'

interface AICapability {
  capability_id: string
  capability_name: string
  capability_category: string
  capability_description?: string
  can_handle: boolean
  requires_verification: boolean
  auto_escalate: boolean
  limitations: string[]
  conditions: any
  is_active: boolean
}

function AICapabilitiesContent() {
  const { user, loading: userLoading } = useAuth()
  const [capabilities, setCapabilities] = useState<AICapability[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditor, setShowEditor] = useState(false)
  const [editingCapability, setEditingCapability] = useState<AICapability | null>(null)
  const [canManage, setCanManage] = useState(false)

  useEffect(() => {
    if (!userLoading && user) {
      checkPermissions()
      fetchCapabilities()
    }
  }, [user, userLoading])

  async function checkPermissions() {
    if (user) {
      const permission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
      setCanManage(permission)
    }
  }

  async function fetchCapabilities() {
    setLoading(true)
    try {
      const response = await fetch('/api/v1/support/ai/capabilities')
      if (!response.ok) {
        if (response.status === 403) {
          setCapabilities([])
          return
        }
        throw new Error('Failed to fetch capabilities')
      }
      const data = await response.json()
      setCapabilities(data.capabilities || [])
    } catch (error) {
      console.error('Error fetching capabilities:', error)
      setCapabilities([])
    } finally {
      setLoading(false)
    }
  }

  function handleCreate() {
    setEditingCapability(null)
    setShowEditor(true)
  }

  function handleEdit(capability: AICapability) {
    setEditingCapability(capability)
    setShowEditor(true)
  }

  function handleClose() {
    setShowEditor(false)
    setEditingCapability(null)
    fetchCapabilities()
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading AI capabilities...</p>
      </div>
    )
  }

  if (showEditor) {
    return <AICapabilityEditor capability={editingCapability} onClose={handleClose} onSave={handleClose} />
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-tv-text-primary">AI Capabilities</h1>
          <p className="text-sm text-tv-text-secondary mt-1">Define what AI can and cannot handle</p>
        </div>
        {canManage && (
          <Button onClick={handleCreate} className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
            <Plus className="h-4 w-4 mr-2" /> New Capability
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {capabilities.length === 0 ? (
          <Card className="col-span-full bg-tv-bg-secondary border-tv-border">
            <CardContent className="p-12 text-center">
              <Brain className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
              <p className="text-tv-text-secondary mb-2">No AI capabilities defined</p>
              {canManage && (
                <Button onClick={handleCreate} className="mt-4 bg-tv-accent-primary hover:bg-tv-accent-primary/90">
                  Create First Capability
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          capabilities.map((capability) => (
            <Card key={capability.capability_id} className="bg-tv-bg-secondary border-tv-border">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-tv-text-primary">{capability.capability_name}</CardTitle>
                  <span className={`rounded-pill px-2 py-1 text-xs font-medium ${
                    capability.can_handle
                      ? 'bg-green-500/20 text-green-500'
                      : capability.auto_escalate
                      ? 'bg-red-500/20 text-red-500'
                      : 'bg-yellow-500/20 text-yellow-500'
                  }`}>
                    {capability.can_handle ? 'Can Handle' : capability.auto_escalate ? 'Auto-Escalate' : 'Requires Verification'}
                  </span>
                </div>
                {capability.capability_description && (
                  <p className="text-sm text-tv-text-secondary mt-2">{capability.capability_description}</p>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-tv-text-secondary">Category:</span>
                    <span className="font-medium text-tv-text-primary capitalize">{capability.capability_category}</span>
                  </div>
                  {capability.limitations && capability.limitations.length > 0 && (
                    <div>
                      <span className="text-tv-text-secondary text-xs">Limitations:</span>
                      <ul className="list-disc list-inside text-xs text-tv-text-secondary mt-1">
                        {capability.limitations.slice(0, 3).map((lim, i) => (
                          <li key={i}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {canManage && (
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(capability)}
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

export default function AICapabilitiesPage() {
  const allowedRoles = [Roles.SUPER_ADMIN, Roles.ADMIN]
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <AICapabilitiesContent />
    </AuthGuard>
  )
}

