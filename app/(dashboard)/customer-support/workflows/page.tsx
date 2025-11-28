'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Play, Pause, Workflow, FileText, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/hooks/useAuth'
import { Permissions, Roles, hasPermission } from '@/lib/rbac'
import Link from 'next/link'
import WorkflowBuilder from '@/components/support/WorkflowBuilder'

interface Workflow {
  workflow_id: string
  workflow_name: string
  workflow_description?: string
  trigger_type: string
  is_active: boolean
  is_draft: boolean
  execution_count: number
  success_count: number
  failure_count: number
  created_at: string
  updated_at: string
}

function WorkflowsContent() {
  const { user, loading: userLoading } = useAuth()
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loading, setLoading] = useState(true)
  const [showBuilder, setShowBuilder] = useState(false)
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null)
  const [canManage, setCanManage] = useState(false)

  useEffect(() => {
    if (!userLoading && user) {
      checkPermissions()
      fetchWorkflows()
    }
  }, [user, userLoading])

  async function checkPermissions() {
    if (user) {
      const permission = await hasPermission(user.id, Permissions.MANAGE_AUTOMATION_RULES)
      setCanManage(permission)
    }
  }

  async function fetchWorkflows() {
    setLoading(true)
    try {
      const response = await fetch('/api/v1/support/workflows')
      if (!response.ok) {
        if (response.status === 403) {
          setWorkflows([])
          return
        }
        throw new Error('Failed to fetch workflows')
      }
      const data = await response.json()
      setWorkflows(data.workflows || [])
    } catch (error) {
      console.error('Error fetching workflows:', error)
      setWorkflows([])
    } finally {
      setLoading(false)
    }
  }

  async function handleToggle(workflowId: string, isActive: boolean) {
    try {
      const response = await fetch(`/api/v1/support/workflows/${workflowId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !isActive }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to toggle workflow')
      }

      await fetchWorkflows()
    } catch (error: any) {
      console.error('Error toggling workflow:', error)
      alert('Failed to toggle workflow: ' + error.message)
    }
  }

  async function handleDelete(workflowId: string) {
    if (!confirm('Are you sure you want to delete this workflow?')) return

    try {
      const response = await fetch(`/api/v1/support/workflows/${workflowId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to delete workflow')
      }

      await fetchWorkflows()
    } catch (error: any) {
      console.error('Error deleting workflow:', error)
      alert('Failed to delete workflow: ' + error.message)
    }
  }

  function handleEdit(workflow: Workflow) {
    setEditingWorkflow(workflow)
    setShowBuilder(true)
  }

  function handleCreate() {
    setEditingWorkflow(null)
    setShowBuilder(true)
  }

  function handleBuilderClose() {
    setShowBuilder(false)
    setEditingWorkflow(null)
    fetchWorkflows()
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading workflows...</p>
      </div>
    )
  }

  if (showBuilder) {
    return (
      <WorkflowBuilder
        workflow={editingWorkflow}
        onClose={handleBuilderClose}
        onSave={handleBuilderClose}
      />
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-tv-text-primary">Automation Workflows</h1>
          <p className="text-sm text-tv-text-secondary mt-1">Create visual workflows to automate support processes</p>
        </div>
        <div className="flex gap-2">
          <Link href="/customer-support/automation">
            <Button variant="outline" className="border-tv-border text-tv-text-secondary hover:bg-tv-bg-primary">
              <FileText className="h-4 w-4 mr-2" /> Simple Rules
            </Button>
          </Link>
          {canManage && (
            <Button onClick={handleCreate} className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
              <Plus className="h-4 w-4 mr-2" /> New Workflow
            </Button>
          )}
        </div>
      </div>

      {workflows.length === 0 ? (
        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardContent className="p-12 text-center">
            <Workflow className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
            <p className="text-tv-text-secondary mb-2">No workflows defined yet</p>
            <p className="text-xs text-tv-text-secondary mb-4">Create visual workflows to automate your support processes</p>
            {canManage && (
              <Button onClick={handleCreate} className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
                <Plus className="h-4 w-4 mr-2" /> Create First Workflow
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workflows.map((workflow) => (
            <Card key={workflow.workflow_id} className="bg-tv-bg-secondary border-tv-border hover:border-tv-accent-primary/30 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium text-tv-text-primary">{workflow.workflow_name}</CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleToggle(workflow.workflow_id, workflow.is_active)}
                    title={workflow.is_active ? 'Disable Workflow' : 'Enable Workflow'}
                  >
                    {workflow.is_active ? <Play className="h-5 w-5 text-green-500" /> : <Pause className="h-5 w-5 text-gray-500" />}
                  </Button>
                  {canManage && (
                    <>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(workflow)} title="Edit Workflow">
                        <Edit className="h-4 w-4 text-tv-text-secondary" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(workflow.workflow_id)} title="Delete Workflow">
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {workflow.workflow_description && (
                  <p className="text-sm text-tv-text-secondary mb-2">{workflow.workflow_description}</p>
                )}
                <div className="space-y-1 text-xs text-tv-text-secondary">
                  <p><strong>Trigger:</strong> <span className="capitalize">{workflow.trigger_type.replace('_', ' ')}</span></p>
                  <p><strong>Status:</strong> <span className={`font-semibold ${workflow.is_active ? 'text-green-400' : 'text-red-400'}`}>{workflow.is_active ? 'Active' : 'Inactive'}</span> {workflow.is_draft && <span className="text-yellow-400">(Draft)</span>}</p>
                  <p><strong>Executions:</strong> {workflow.execution_count} ({workflow.success_count} success, {workflow.failure_count} failed)</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default function WorkflowsPage() {
  const allowedRoles = [Roles.SUPER_ADMIN, Roles.ADMIN]
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <WorkflowsContent />
    </AuthGuard>
  )
}

