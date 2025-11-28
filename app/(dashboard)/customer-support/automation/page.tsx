'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, ToggleLeft, ToggleRight, Settings, Zap, Workflow } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { Permissions, Roles, hasPermission } from '@/lib/rbac'
import WorkflowBuilder from '@/components/support/WorkflowBuilder'

interface AutomationRule {
  rule_id: string
  name: string
  description: string
  rule_type: 'round_robin' | 'by_category' | 'by_priority' | 'custom'
  enabled: boolean
  conditions: Record<string, any>
  actions: Record<string, any>
}

export default function AutomationRulesPage() {
  const [rules, setRules] = useState<AutomationRule[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null)

  useEffect(() => {
    fetchRules()
  }, [])

  async function fetchRules() {
    try {
      setLoading(true)
      const response = await fetch('/api/v1/support/automation-rules')
      if (!response.ok) throw new Error('Failed to fetch rules')
      const data = await response.json()
      setRules(data.rules || [])
    } catch (error: any) {
      console.error('Error fetching rules:', error)
    } finally {
      setLoading(false)
    }
  }

  async function toggleRule(ruleId: string, enabled: boolean) {
    try {
      const response = await fetch(`/api/v1/support/automation-rules/${ruleId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      })
      if (!response.ok) throw new Error('Failed to update rule')
      await fetchRules()
    } catch (error: any) {
      console.error('Error toggling rule:', error)
      alert('Failed to update rule: ' + error.message)
    }
  }

  async function deleteRule(ruleId: string) {
    if (!confirm('Are you sure you want to delete this rule?')) return

    try {
      const response = await fetch(`/api/v1/support/automation-rules/${ruleId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Failed to delete rule')
      await fetchRules()
    } catch (error: any) {
      console.error('Error deleting rule:', error)
      alert('Failed to delete rule: ' + error.message)
    }
  }

  if (loading) {
    return (
      <AuthGuard requiredRole={['admin', 'super_admin']}>
        <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
          <p className="text-sm text-tv-text-secondary">Loading automation rules...</p>
        </div>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard requiredRole={['admin', 'super_admin']}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-tv-text-primary">Automation Rules</h1>
            <p className="text-sm text-tv-text-secondary mt-1">
              Manage rules for automatically assigning and routing tickets
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setShowCreateModal(true)}
              variant="outline"
              className="border-tv-border text-tv-text-secondary hover:bg-tv-bg-primary"
            >
              <Workflow className="h-4 w-4 mr-2" /> Visual Builder
            </Button>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
            >
              <Plus className="h-4 w-4 mr-2" /> New Rule
            </Button>
          </div>
        </div>

        {/* Rules List */}
        <div className="space-y-4">
          {rules.length === 0 ? (
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-8 text-center">
              <p className="text-sm text-tv-text-secondary">No automation rules configured</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-4 rounded-lg bg-tv-accent-primary px-4 py-2 text-sm font-medium text-tv-text-primary hover:bg-tv-accent-primary/90"
              >
                Create Your First Rule
              </button>
            </div>
          ) : (
            rules.map((rule) => (
              <div
                key={rule.rule_id}
                className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-sm font-semibold text-tv-text-primary">{rule.name}</h3>
                      <span
                        className={`rounded-pill px-2 py-1 text-[10px] font-medium ${
                          rule.enabled
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : 'bg-tv-bg-primary text-tv-text-secondary'
                        }`}
                      >
                        {rule.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <span className="rounded-pill bg-tv-bg-primary px-2 py-1 text-[10px] font-medium text-tv-text-secondary capitalize">
                        {rule.rule_type.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-tv-text-secondary mb-3">{rule.description}</p>
                    
                    {/* Rule Details */}
                    <div className="space-y-2 text-xs">
                      {rule.rule_type === 'by_category' && rule.actions.category_map && (
                        <div>
                          <span className="text-tv-text-secondary">Category Mapping: </span>
                          <span className="text-tv-text-primary">
                            {Object.entries(rule.actions.category_map)
                              .map(([cat, roles]) => `${cat} → ${Array.isArray(roles) ? roles.join(', ') : roles}`)
                              .join(', ')}
                          </span>
                        </div>
                      )}
                      {rule.rule_type === 'by_priority' && rule.actions.priority_map && (
                        <div>
                          <span className="text-tv-text-secondary">Priority Mapping: </span>
                          <span className="text-tv-text-primary">
                            {Object.entries(rule.actions.priority_map)
                              .map(([pri, roles]) => `${pri} → ${Array.isArray(roles) ? roles.join(', ') : roles}`)
                              .join(', ')}
                          </span>
                        </div>
                      )}
                      {rule.rule_type === 'round_robin' && (
                        <div>
                          <span className="text-tv-text-secondary">Method: </span>
                          <span className="text-tv-text-primary">Assign to team member with least open tickets</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => toggleRule(rule.rule_id, !rule.enabled)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        rule.enabled
                          ? 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      }`}
                    >
                      {rule.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={() => setEditingRule(rule)}
                      className="rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteRule(rule.rule_id)}
                      className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Create/Edit Modal with Workflow Builder */}
        {(showCreateModal || editingRule) && (
          <div className="fixed inset-0 z-50 bg-tv-bg-primary">
            <WorkflowBuilder
              initialWorkflow={
                editingRule?.conditions?.workflow
                  ? {
                      nodes: editingRule.conditions.workflow.nodes || [],
                      edges: editingRule.conditions.workflow.edges || [],
                    }
                  : undefined
              }
              onSave={async (workflow) => {
                try {
                  const ruleData = {
                    rule_name: editingRule?.name || 'New Workflow Rule',
                    description: editingRule?.description || 'Automated workflow',
                    rule_type: 'custom',
                    conditions: { workflow },
                    actions: editingRule?.actions || {},
                    is_enabled: editingRule?.enabled !== false,
                  }

                  const url = editingRule
                    ? `/api/v1/support/automation-rules/${editingRule.rule_id}`
                    : '/api/v1/support/automation-rules'
                  const method = editingRule ? 'PATCH' : 'POST'

                  const response = await fetch(url, {
                    method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(ruleData),
                  })

                  if (!response.ok) throw new Error('Failed to save workflow')
                  await fetchRules()
                  setShowCreateModal(false)
                  setEditingRule(null)
                } catch (error: any) {
                  console.error('Error saving workflow:', error)
                  alert('Failed to save workflow: ' + error.message)
                }
              }}
              onCancel={() => {
                setShowCreateModal(false)
                setEditingRule(null)
              }}
            />
          </div>
        )}
      </div>
    </AuthGuard>
  )
}

