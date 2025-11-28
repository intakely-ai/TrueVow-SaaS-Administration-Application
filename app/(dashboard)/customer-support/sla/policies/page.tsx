'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Clock, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { Permissions, Roles, hasPermission } from '@/lib/rbac'
import SLAPolicyEditor from '@/components/support/SLAPolicyEditor'

interface SLAPolicy {
  policy_id: string
  policy_name: string
  priority_level: 'P1' | 'P2' | 'P3' | 'P4'
  first_response_sla_minutes: number
  resolution_sla_hours?: number
  escalation_tiers: any[]
  business_hours_enabled: boolean
  is_active: boolean
}

function SLAPoliciesContent() {
  const { user, loading: userLoading } = useAuth()
  const [policies, setPolicies] = useState<SLAPolicy[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditor, setShowEditor] = useState(false)
  const [editingPolicy, setEditingPolicy] = useState<SLAPolicy | null>(null)
  const [canManage, setCanManage] = useState(false)

  useEffect(() => {
    if (!userLoading && user) {
      checkPermissions()
      fetchPolicies()
    }
  }, [user, userLoading])

  async function checkPermissions() {
    if (user) {
      const permission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
      setCanManage(permission)
    }
  }

  async function fetchPolicies() {
    setLoading(true)
    try {
      const response = await fetch('/api/v1/support/sla/policies')
      if (!response.ok) {
        if (response.status === 403) {
          setPolicies([])
          return
        }
        throw new Error('Failed to fetch policies')
      }
      const data = await response.json()
      setPolicies(data.policies || [])
    } catch (error) {
      console.error('Error fetching policies:', error)
      setPolicies([])
    } finally {
      setLoading(false)
    }
  }

  function handleCreate() {
    setEditingPolicy(null)
    setShowEditor(true)
  }

  function handleEdit(policy: SLAPolicy) {
    setEditingPolicy(policy)
    setShowEditor(true)
  }

  function handleClose() {
    setShowEditor(false)
    setEditingPolicy(null)
    fetchPolicies()
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading SLA policies...</p>
      </div>
    )
  }

  if (showEditor) {
    return <SLAPolicyEditor policy={editingPolicy} onClose={handleClose} onSave={handleClose} />
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-tv-text-primary">SLA Policies</h1>
          <p className="text-sm text-tv-text-secondary mt-1">Configure response time SLAs and escalation tiers</p>
        </div>
        {canManage && (
          <Button onClick={handleCreate} className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
            <Plus className="h-4 w-4 mr-2" /> New Policy
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {policies.length === 0 ? (
          <Card className="col-span-full bg-tv-bg-secondary border-tv-border">
            <CardContent className="p-12 text-center">
              <Clock className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
              <p className="text-tv-text-secondary mb-2">No SLA policies defined</p>
              {canManage && (
                <Button onClick={handleCreate} className="mt-4 bg-tv-accent-primary hover:bg-tv-accent-primary/90">
                  Create First Policy
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          policies.map((policy) => (
            <Card key={policy.policy_id} className="bg-tv-bg-secondary border-tv-border">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-tv-text-primary">{policy.policy_name}</CardTitle>
                  <span className={`rounded-pill px-2 py-1 text-xs font-medium ${
                    policy.priority_level === 'P1' ? 'bg-red-500/20 text-red-500' :
                    policy.priority_level === 'P2' ? 'bg-orange-500/20 text-orange-500' :
                    policy.priority_level === 'P3' ? 'bg-yellow-500/20 text-yellow-500' :
                    'bg-blue-500/20 text-blue-500'
                  }`}>
                    {policy.priority_level}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-tv-text-secondary">First Response:</span>
                    <span className="font-medium text-tv-text-primary">{policy.first_response_sla_minutes} min</span>
                  </div>
                  {policy.resolution_sla_hours && (
                    <div className="flex items-center justify-between">
                      <span className="text-tv-text-secondary">Resolution:</span>
                      <span className="font-medium text-tv-text-primary">{policy.resolution_sla_hours} hours</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-tv-text-secondary">Escalation Tiers:</span>
                    <span className="font-medium text-tv-text-primary">{policy.escalation_tiers?.length || 0}</span>
                  </div>
                  {canManage && (
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(policy)}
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

export default function SLAPoliciesPage() {
  const allowedRoles = [Roles.SUPER_ADMIN, Roles.ADMIN]
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <SLAPoliciesContent />
    </AuthGuard>
  )
}
