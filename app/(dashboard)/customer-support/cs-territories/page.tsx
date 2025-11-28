'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Users, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { Permissions, Roles, hasPermission } from '@/lib/rbac'
import CSTerritoryEditor from '@/components/support/CSTerritoryEditor'

interface CSTerritory {
  assignment_id: string
  tenant_id: string
  cs_manager_id: string
  solutions_engineer_id?: string
  cs_rep_id?: string
  territory_name?: string
  region?: string
  auto_assign_tickets: boolean
  cs_manager?: {
    first_name: string
    last_name: string
    email: string
  }
  solutions_engineer?: {
    first_name: string
    last_name: string
    email: string
  }
  cs_rep?: {
    first_name: string
    last_name: string
    email: string
  }
  tenant?: {
    firm_name: string
  }
}

function CSTerritoriesContent() {
  const { user, loading: userLoading } = useAuth()
  const [territories, setTerritories] = useState<CSTerritory[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditor, setShowEditor] = useState(false)
  const [editingTerritory, setEditingTerritory] = useState<CSTerritory | null>(null)
  const [canManage, setCanManage] = useState(false)

  useEffect(() => {
    if (!userLoading && user) {
      checkPermissions()
      fetchTerritories()
    }
  }, [user, userLoading])

  async function checkPermissions() {
    if (user) {
      const permission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
      setCanManage(permission)
    }
  }

  async function fetchTerritories() {
    setLoading(true)
    try {
      const response = await fetch('/api/v1/support/cs-territories')
      if (!response.ok) {
        if (response.status === 403) {
          setTerritories([])
          return
        }
        throw new Error('Failed to fetch territories')
      }
      const data = await response.json()
      setTerritories(data.assignments || [])
    } catch (error) {
      console.error('Error fetching territories:', error)
      setTerritories([])
    } finally {
      setLoading(false)
    }
  }

  function handleCreate() {
    setEditingTerritory(null)
    setShowEditor(true)
  }

  function handleEdit(territory: CSTerritory) {
    setEditingTerritory(territory)
    setShowEditor(true)
  }

  function handleClose() {
    setShowEditor(false)
    setEditingTerritory(null)
    fetchTerritories()
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading territories...</p>
      </div>
    )
  }

  if (showEditor) {
    return <CSTerritoryEditor territory={editingTerritory} onClose={handleClose} onSave={handleClose} />
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-tv-text-primary">CS Territory Assignments</h1>
          <p className="text-sm text-tv-text-secondary mt-1">Manage customer success team assignments by territory</p>
        </div>
        {canManage && (
          <Button onClick={handleCreate} className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
            <Plus className="h-4 w-4 mr-2" /> New Assignment
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {territories.length === 0 ? (
          <Card className="col-span-full bg-tv-bg-secondary border-tv-border">
            <CardContent className="p-12 text-center">
              <MapPin className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
              <p className="text-tv-text-secondary mb-2">No territory assignments defined</p>
              {canManage && (
                <Button onClick={handleCreate} className="mt-4 bg-tv-accent-primary hover:bg-tv-accent-primary/90">
                  Create First Assignment
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          territories.map((territory) => (
            <Card key={territory.assignment_id} className="bg-tv-bg-secondary border-tv-border">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-tv-text-primary">
                  {territory.tenant?.firm_name || 'Unassigned Tenant'}
                </CardTitle>
                {territory.territory_name && (
                  <p className="text-sm text-tv-text-secondary mt-1">{territory.territory_name}</p>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {territory.cs_manager && (
                    <div>
                      <div className="text-xs text-tv-text-secondary mb-1">CS Manager</div>
                      <div className="text-sm font-medium text-tv-text-primary">
                        {territory.cs_manager.first_name} {territory.cs_manager.last_name}
                      </div>
                      <div className="text-xs text-tv-text-secondary">{territory.cs_manager.email}</div>
                    </div>
                  )}
                  {territory.solutions_engineer && (
                    <div>
                      <div className="text-xs text-tv-text-secondary mb-1">Solutions Engineer</div>
                      <div className="text-sm font-medium text-tv-text-primary">
                        {territory.solutions_engineer.first_name} {territory.solutions_engineer.last_name}
                      </div>
                    </div>
                  )}
                  {territory.cs_rep && (
                    <div>
                      <div className="text-xs text-tv-text-secondary mb-1">CS Rep</div>
                      <div className="text-sm font-medium text-tv-text-primary">
                        {territory.cs_rep.first_name} {territory.cs_rep.last_name}
                      </div>
                    </div>
                  )}
                  {canManage && (
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(territory)}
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

export default function CSTerritoriesPage() {
  const allowedRoles = [Roles.SUPER_ADMIN, Roles.ADMIN]
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <CSTerritoriesContent />
    </AuthGuard>
  )
}
