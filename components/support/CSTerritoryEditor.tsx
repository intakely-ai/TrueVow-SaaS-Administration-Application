'use client'

import { useState, useEffect } from 'react'
import { X, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'

interface CSTerritory {
  assignment_id?: string
  tenant_id: string
  cs_manager_id: string
  solutions_engineer_id?: string
  cs_rep_id?: string
  territory_name?: string
  territory_description?: string
  region?: string
  auto_assign_tickets: boolean
}

interface CSTerritoryEditorProps {
  territory?: CSTerritory | null
  onClose: () => void
  onSave: () => void
}

export default function CSTerritoryEditor({ territory, onClose, onSave }: CSTerritoryEditorProps) {
  const [tenantId, setTenantId] = useState(territory?.tenant_id || '')
  const [csManagerId, setCsManagerId] = useState(territory?.cs_manager_id || '')
  const [solutionsEngineerId, setSolutionsEngineerId] = useState(territory?.solutions_engineer_id || '')
  const [csRepId, setCsRepId] = useState(territory?.cs_rep_id || '')
  const [territoryName, setTerritoryName] = useState(territory?.territory_name || '')
  const [territoryDescription, setTerritoryDescription] = useState(territory?.territory_description || '')
  const [region, setRegion] = useState(territory?.region || '')
  const [autoAssign, setAutoAssign] = useState(territory?.auto_assign_tickets !== false)
  const [tenants, setTenants] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchTenants()
    fetchUsers()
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

  async function fetchUsers() {
    try {
      const response = await fetch('/api/v1/users?role=customer_success')
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users || [])
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    }
  }

  async function handleSave() {
    if (!tenantId || !csManagerId) {
      alert('Tenant and CS Manager are required')
      return
    }

    setSaving(true)
    try {
      const url = territory?.assignment_id
        ? `/api/v1/support/cs-territories/${territory.assignment_id}`
        : '/api/v1/support/cs-territories'

      const method = territory?.assignment_id ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tenantId,
          cs_manager_id: csManagerId,
          solutions_engineer_id: solutionsEngineerId || null,
          cs_rep_id: csRepId || null,
          territory_name: territoryName || null,
          territory_description: territoryDescription || null,
          region: region || null,
          auto_assign_tickets: autoAssign,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save territory')
      }

      onSave()
    } catch (error: any) {
      console.error('Error saving territory:', error)
      alert('Failed to save territory: ' + error.message)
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
            {territory ? 'Edit Territory Assignment' : 'Create Territory Assignment'}
          </h2>
          <button onClick={onClose} className="text-tv-text-secondary hover:text-tv-text-primary">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="tenant_id" className="text-tv-text-secondary">Tenant / Law Firm</Label>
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
              <Label htmlFor="cs_manager_id" className="text-tv-text-secondary">CS Manager *</Label>
              <Select value={csManagerId} onValueChange={setCsManagerId}>
                <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                  <SelectValue placeholder="Select CS Manager" />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  {users.map((user) => (
                    <SelectItem key={user.admin_id} value={user.admin_id}>
                      {user.first_name} {user.last_name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="solutions_engineer_id" className="text-tv-text-secondary">Solutions Engineer (Optional)</Label>
              <Select value={solutionsEngineerId} onValueChange={setSolutionsEngineerId}>
                <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                  <SelectValue placeholder="Select Solutions Engineer" />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  <SelectItem value="">None</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.admin_id} value={user.admin_id}>
                      {user.first_name} {user.last_name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="cs_rep_id" className="text-tv-text-secondary">CS Rep (Optional)</Label>
              <Select value={csRepId} onValueChange={setCsRepId}>
                <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                  <SelectValue placeholder="Select CS Rep" />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  <SelectItem value="">None</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.admin_id} value={user.admin_id}>
                      {user.first_name} {user.last_name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="territory_name" className="text-tv-text-secondary">Territory Name (Optional)</Label>
              <Input
                id="territory_name"
                value={territoryName}
                onChange={(e) => setTerritoryName(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="e.g., West Coast, Enterprise Accounts"
              />
            </div>

            <div>
              <Label htmlFor="region" className="text-tv-text-secondary">Region (Optional)</Label>
              <Input
                id="region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="e.g., US West, Europe"
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="auto_assign"
                checked={autoAssign}
                onCheckedChange={(checked) => setAutoAssign(!!checked)}
              />
              <Label htmlFor="auto_assign" className="text-tv-text-secondary">Auto-assign tickets to this team</Label>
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
            disabled={saving || !tenantId || !csManagerId}
            className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
          >
            {saving ? 'Saving...' : 'Save Assignment'}
          </Button>
        </div>
      </div>
    </div>
  )
}

