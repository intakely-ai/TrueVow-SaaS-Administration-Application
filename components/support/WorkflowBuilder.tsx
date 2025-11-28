'use client'

import { useState, useEffect } from 'react'
import { X, Save, Play, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface WorkflowNode {
  id: string
  type: 'trigger' | 'condition' | 'action'
  data: any
  position?: { x: number; y: number }
}

interface WorkflowEdge {
  source: string
  target: string
}

interface Workflow {
  workflow_id?: string
  workflow_name: string
  workflow_description?: string
  trigger_type: string
  workflow_definition: {
    nodes: WorkflowNode[]
    edges: WorkflowEdge[]
  }
  is_active: boolean
  is_draft: boolean
}

interface WorkflowBuilderProps {
  workflow?: Workflow | null
  onClose: () => void
  onSave: () => void
}

export default function WorkflowBuilder({ workflow, onClose, onSave }: WorkflowBuilderProps) {
  const [workflowName, setWorkflowName] = useState(workflow?.workflow_name || '')
  const [workflowDescription, setWorkflowDescription] = useState(workflow?.workflow_description || '')
  const [triggerType, setTriggerType] = useState(workflow?.trigger_type || 'ticket_created')
  const [nodes, setNodes] = useState<WorkflowNode[]>(workflow?.workflow_definition?.nodes || [])
  const [edges, setEdges] = useState<WorkflowEdge[]>(workflow?.workflow_definition?.edges || [])
  const [saving, setSaving] = useState(false)

  // Initialize with a trigger node if empty
  useEffect(() => {
    if (nodes.length === 0) {
      addNode('trigger')
    }
  }, [])

  function addNode(type: 'trigger' | 'condition' | 'action') {
    const newNode: WorkflowNode = {
      id: `node_${Date.now()}`,
      type,
      data: {
        label: type === 'trigger' ? 'Trigger' : type === 'condition' ? 'Condition' : 'Action',
        ...(type === 'trigger' && { trigger_type: triggerType }),
      },
      position: { x: nodes.length * 200, y: 100 },
    }
    setNodes([...nodes, newNode])
  }

  function removeNode(nodeId: string) {
    setNodes(nodes.filter(n => n.id !== nodeId))
    setEdges(edges.filter(e => e.source !== nodeId && e.target !== nodeId))
  }

  function updateNode(nodeId: string, updates: Partial<WorkflowNode>) {
    setNodes(nodes.map(n => n.id === nodeId ? { ...n, ...updates } : n))
  }

  function addEdge(source: string, target: string) {
    if (edges.find(e => e.source === source && e.target === target)) return
    setEdges([...edges, { source, target }])
  }

  async function handleSave() {
    if (!workflowName.trim()) {
      alert('Workflow name is required')
      return
    }

    if (nodes.length === 0) {
      alert('Workflow must have at least one node')
      return
    }

    setSaving(true)
    try {
      const workflowDefinition = {
        nodes,
        edges,
      }

      const url = workflow?.workflow_id
        ? `/api/v1/support/workflows/${workflow.workflow_id}`
        : '/api/v1/support/workflows'

      const method = workflow?.workflow_id ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflow_name: workflowName,
          workflow_description: workflowDescription,
          workflow_definition: workflowDefinition,
          trigger_type: triggerType,
          is_draft: true,  // Start as draft
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save workflow')
      }

      onSave()
    } catch (error: any) {
      console.error('Error saving workflow:', error)
      alert('Failed to save workflow: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-tv-bg-primary rounded-lg border border-tv-border w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-tv-border">
          <h2 className="text-lg font-semibold text-tv-text-primary">
            {workflow ? 'Edit Workflow' : 'Create New Workflow'}
          </h2>
          <button
            onClick={onClose}
            className="text-tv-text-secondary hover:text-tv-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Basic Info */}
          <div className="mb-6 space-y-4">
            <div>
              <Label htmlFor="workflow_name" className="text-tv-text-secondary">Workflow Name</Label>
              <Input
                id="workflow_name"
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="e.g., Auto-assign high-priority tickets"
              />
            </div>
            <div>
              <Label htmlFor="workflow_description" className="text-tv-text-secondary">Description</Label>
              <Textarea
                id="workflow_description"
                value={workflowDescription}
                onChange={(e) => setWorkflowDescription(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="Describe what this workflow does..."
                rows={2}
              />
            </div>
            <div>
              <Label htmlFor="trigger_type" className="text-tv-text-secondary">Trigger Type</Label>
              <Select value={triggerType} onValueChange={setTriggerType}>
                <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  <SelectItem value="ticket_created">Ticket Created</SelectItem>
                  <SelectItem value="ticket_updated">Ticket Updated</SelectItem>
                  <SelectItem value="message_received">Message Received</SelectItem>
                  <SelectItem value="status_changed">Status Changed</SelectItem>
                  <SelectItem value="priority_changed">Priority Changed</SelectItem>
                  <SelectItem value="sla_breached">SLA Breached</SelectItem>
                  <SelectItem value="customer_replied">Customer Replied</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Workflow Builder (Simplified Visual Representation) */}
          <div className="mb-6">
            <Label className="text-tv-text-secondary mb-2 block">Workflow Nodes</Label>
            <div className="bg-tv-bg-secondary rounded-lg border border-tv-border p-4 min-h-[300px]">
              {nodes.length === 0 ? (
                <div className="text-center py-12 text-tv-text-secondary">
                  <p>No nodes yet. Add a trigger to get started.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {nodes.map((node, index) => (
                    <div
                      key={node.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-tv-border bg-tv-bg-primary"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`rounded-pill px-2 py-1 text-xs font-medium ${
                            node.type === 'trigger' ? 'bg-blue-500/20 text-blue-500' :
                            node.type === 'condition' ? 'bg-yellow-500/20 text-yellow-500' :
                            'bg-green-500/20 text-green-500'
                          }`}>
                            {node.type}
                          </span>
                          <span className="text-sm font-medium text-tv-text-primary">{node.data.label}</span>
                        </div>
                      </div>
                      {node.type !== 'trigger' && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeNode(node.id)}
                          className="text-red-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                      {index < nodes.length - 1 && (
                        <div className="text-tv-text-secondary">→</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-3 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => addNode('condition')}
                className="border-tv-border text-tv-text-secondary hover:bg-tv-bg-primary"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Condition
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => addNode('action')}
                className="border-tv-border text-tv-text-secondary hover:bg-tv-bg-primary"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Action
              </Button>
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
            disabled={saving || !workflowName.trim()}
            className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
          >
            {saving ? 'Saving...' : 'Save Workflow'}
          </Button>
        </div>
      </div>
    </div>
  )
}
