'use client'

import { useState } from 'react'
import { X, Save, Calendar, Target, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface OutcomeCreationFormProps {
  onClose: () => void
  onSave: () => void
  templateId?: string
}

export default function OutcomeCreationForm({ onClose, onSave, templateId }: OutcomeCreationFormProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [outcomeType, setOutcomeType] = useState('ticket_resolved')
  const [priority, setPriority] = useState('medium')
  const [targetValue, setTargetValue] = useState('')
  const [currentValue, setCurrentValue] = useState('0')
  const [deadline, setDeadline] = useState('')
  const [saving, setSaving] = useState(false)

  // Load template if provided
  useState(() => {
    if (templateId) {
      fetch(`/api/v1/time-tracking/outcomes/templates/${templateId}`)
        .then(res => res.json())
        .then(data => {
          if (data.template) {
            setTitle(data.template.title || '')
            setDescription(data.template.description || '')
            setOutcomeType(data.template.outcomeType || 'ticket_resolved')
            setPriority(data.template.priority || 'medium')
            setTargetValue(data.template.targetValue?.toString() || '')
            setDeadline(data.template.deadline || '')
          }
        })
        .catch(err => console.error('Error loading template:', err))
    }
  })

  async function handleSave() {
    if (!title.trim()) {
      alert('Title is required')
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/v1/time-tracking/outcomes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outcomeTitle: title,
          outcomeDescription: description,
          outcomeType,
          priority,
          targetValue: targetValue ? parseFloat(targetValue) : null,
          currentValue: parseFloat(currentValue) || 0,
          deadline: deadline || null,
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to create outcome')
      }

      onSave()
    } catch (error: any) {
      console.error('Error creating outcome:', error)
      alert('Failed to create outcome: ' + error.message)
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
            {templateId ? 'Create Outcome from Template' : 'Create New Outcome'}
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
                placeholder="e.g., Resolve 50 support tickets this week"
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
                placeholder="Describe what this outcome measures"
                rows={3}
              />
            </div>

            {/* Row 1: Type, Priority */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="outcomeType" className="text-tv-text-secondary">Type</Label>
                <Select value={outcomeType} onValueChange={setOutcomeType}>
                  <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectItem value="ticket_resolved">Tickets Resolved</SelectItem>
                    <SelectItem value="tenant_onboarded">Tenants Onboarded</SelectItem>
                    <SelectItem value="leads_qualified">Leads Qualified</SelectItem>
                    <SelectItem value="cases_closed">Cases Closed</SelectItem>
                    <SelectItem value="revenue_generated">Revenue Generated</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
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
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Row 2: Target Value, Current Value */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="targetValue" className="text-tv-text-secondary">Target Value</Label>
                <Input
                  id="targetValue"
                  type="number"
                  step="0.01"
                  min="0"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                  placeholder="e.g., 50"
                />
                <p className="text-xs text-tv-text-secondary mt-1">Leave empty for percentage-based outcomes</p>
              </div>

              <div>
                <Label htmlFor="currentValue" className="text-tv-text-secondary">Current Value</Label>
                <Input
                  id="currentValue"
                  type="number"
                  step="0.01"
                  min="0"
                  value={currentValue}
                  onChange={(e) => setCurrentValue(e.target.value)}
                  className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                  placeholder="0"
                />
              </div>
            </div>

            {/* Deadline */}
            <div>
              <Label htmlFor="deadline" className="text-tv-text-secondary">Deadline</Label>
              <Input
                id="deadline"
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
              />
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
            {saving ? 'Creating...' : 'Create Outcome'}
          </Button>
        </div>
      </div>
    </div>
  )
}

