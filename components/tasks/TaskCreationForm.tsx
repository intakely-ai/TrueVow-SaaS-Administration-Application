'use client'

import { useState } from 'react'
import { X, Save, Calendar, Clock, Users, Tag, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'

interface TaskCreationFormProps {
  onClose: () => void
  onSave: () => void
  templateId?: string
}

export default function TaskCreationForm({ onClose, onSave, templateId }: TaskCreationFormProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [taskType, setTaskType] = useState('general')
  const [priority, setPriority] = useState('medium')
  const [assignedTo, setAssignedTo] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [allocatedHours, setAllocatedHours] = useState('')
  const [relatedModule, setRelatedModule] = useState('')
  const [relatedRecordId, setRelatedRecordId] = useState('')
  const [isShared, setIsShared] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [newTag, setNewTag] = useState('')
  const [saving, setSaving] = useState(false)
  const [users, setUsers] = useState<any[]>([])

  // Load users for assignment
  useState(() => {
    fetch('/api/v1/users')
      .then(res => res.json())
      .then(data => setUsers(data.users || []))
      .catch(err => console.error('Error loading users:', err))
  })

  // Load template if provided
  useState(() => {
    if (templateId) {
      fetch(`/api/v1/tasks/templates/${templateId}`)
        .then(res => res.json())
        .then(data => {
          if (data.template) {
            setTitle(data.template.title || '')
            setDescription(data.template.description || '')
            setTaskType(data.template.taskType || 'general')
            setPriority(data.template.priority || 'medium')
            setAllocatedHours(data.template.allocatedHours?.toString() || '')
          }
        })
        .catch(err => console.error('Error loading template:', err))
    }
  })

  function addTag() {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()])
      setNewTag('')
    }
  }

  function removeTag(tag: string) {
    setTags(tags.filter(t => t !== tag))
  }

  async function handleSave() {
    if (!title.trim()) {
      alert('Title is required')
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskTitle: title,
          taskDescription: description,
          taskType,
          priority,
          assignedTo: assignedTo || null,
          dueDate: dueDate || null,
          allocatedHours: allocatedHours ? parseFloat(allocatedHours) : null,
          relatedModule: relatedModule || null,
          relatedRecordId: relatedRecordId || null,
          isShared,
          tags,
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to create task')
      }

      onSave()
    } catch (error: any) {
      console.error('Error creating task:', error)
      alert('Failed to create task: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-tv-bg-primary rounded-lg border border-tv-border w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-tv-border">
          <h2 className="text-lg font-semibold text-tv-text-primary">
            {templateId ? 'Create Task from Template' : 'Create New Task'}
          </h2>
          <button onClick={onClose} className="text-tv-text-secondary hover:text-tv-text-primary">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            {/* Title */}
            <div>
              <Label htmlFor="title" className="text-tv-text-secondary">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="Enter task title"
              />
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description" className="text-tv-text-secondary">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="Enter task description"
                rows={4}
              />
            </div>

            {/* Row 1: Type, Priority, Assigned To */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="taskType" className="text-tv-text-secondary">Type</Label>
                <Select value={taskType} onValueChange={setTaskType}>
                  <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="customer_support">Customer Support</SelectItem>
                    <SelectItem value="onboarding">Onboarding</SelectItem>
                    <SelectItem value="sales">Sales</SelectItem>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="priority" className="text-tv-text-secondary">Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="assignedTo" className="text-tv-text-secondary">Assign To</Label>
                <Select value={assignedTo} onValueChange={setAssignedTo}>
                  <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectItem value="">Unassigned</SelectItem>
                    {users.map((user) => (
                      <SelectItem key={user.user_id} value={user.user_id}>
                        {user.full_name || user.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Row 2: Due Date, Allocated Hours */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="dueDate" className="text-tv-text-secondary">Due Date</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                />
              </div>

              <div>
                <Label htmlFor="allocatedHours" className="text-tv-text-secondary">Allocated Hours</Label>
                <Input
                  id="allocatedHours"
                  type="number"
                  step="0.5"
                  min="0"
                  value={allocatedHours}
                  onChange={(e) => setAllocatedHours(e.target.value)}
                  className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                  placeholder="0"
                />
              </div>
            </div>

            {/* Row 3: Related Module, Record ID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="relatedModule" className="text-tv-text-secondary">Related Module</Label>
                <Select value={relatedModule} onValueChange={setRelatedModule}>
                  <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectItem value="">None</SelectItem>
                    <SelectItem value="customer_support">Customer Support</SelectItem>
                    <SelectItem value="onboarding">Onboarding</SelectItem>
                    <SelectItem value="sales">Sales</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="relatedRecordId" className="text-tv-text-secondary">Related Record ID</Label>
                <Input
                  id="relatedRecordId"
                  value={relatedRecordId}
                  onChange={(e) => setRelatedRecordId(e.target.value)}
                  className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                  placeholder="e.g., ticket_id, tenant_id"
                />
              </div>
            </div>

            {/* Tags */}
            <div>
              <Label className="text-tv-text-secondary">Tags</Label>
              <div className="mt-1 flex gap-2">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                  className="bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                  placeholder="Add tag and press Enter"
                />
                <Button onClick={addTag} variant="outline" size="sm">
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-tv-bg-secondary px-2 py-1 text-xs text-tv-text-secondary"
                    >
                      {tag}
                      <button onClick={() => removeTag(tag)} className="hover:text-tv-text-primary">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Shared */}
            <div className="flex items-center gap-2">
              <Checkbox
                id="isShared"
                checked={isShared}
                onCheckedChange={(checked) => setIsShared(!!checked)}
              />
              <Label htmlFor="isShared" className="text-tv-text-secondary">Share with team</Label>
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
            disabled={saving || !title.trim()}
            className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
          >
            {saving ? 'Creating...' : 'Create Task'}
          </Button>
        </div>
      </div>
    </div>
  )
}

