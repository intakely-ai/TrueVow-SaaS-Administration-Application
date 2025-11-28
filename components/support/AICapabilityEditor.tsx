'use client'

import { useState } from 'react'
import { X, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'

interface AICapability {
  capability_id?: string
  capability_name: string
  capability_category: string
  capability_description?: string
  can_handle: boolean
  requires_verification: boolean
  auto_escalate: boolean
  limitations: string[]
  conditions: any
  success_message_template?: string
  limitation_message_template?: string
  escalation_message_template?: string
  priority: number
}

interface AICapabilityEditorProps {
  capability?: AICapability | null
  onClose: () => void
  onSave: () => void
}

export default function AICapabilityEditor({ capability, onClose, onSave }: AICapabilityEditorProps) {
  const [capabilityName, setCapabilityName] = useState(capability?.capability_name || '')
  const [category, setCategory] = useState(capability?.capability_category || 'general')
  const [description, setDescription] = useState(capability?.capability_description || '')
  const [canHandle, setCanHandle] = useState(capability?.can_handle !== false)
  const [requiresVerification, setRequiresVerification] = useState(capability?.requires_verification || false)
  const [autoEscalate, setAutoEscalate] = useState(capability?.auto_escalate || false)
  const [limitations, setLimitations] = useState<string>(capability?.limitations?.join(', ') || '')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!capabilityName.trim()) {
      alert('Capability name is required')
      return
    }

    setSaving(true)
    try {
      const limitationsArray = limitations.split(',').map(l => l.trim()).filter(Boolean)

      const url = capability?.capability_id
        ? `/api/v1/support/ai/capabilities/${capability.capability_id}`
        : '/api/v1/support/ai/capabilities'

      const method = capability?.capability_id ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          capability_name: capabilityName,
          capability_category: category,
          capability_description: description || null,
          can_handle: canHandle,
          requires_verification: requiresVerification,
          auto_escalate: autoEscalate,
          limitations: limitationsArray,
          conditions: {},
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save capability')
      }

      onSave()
    } catch (error: any) {
      console.error('Error saving capability:', error)
      alert('Failed to save capability: ' + error.message)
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
            {capability ? 'Edit AI Capability' : 'Create AI Capability'}
          </h2>
          <button onClick={onClose} className="text-tv-text-secondary hover:text-tv-text-primary">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="capability_name" className="text-tv-text-secondary">Capability Name *</Label>
              <Input
                id="capability_name"
                value={capabilityName}
                onChange={(e) => setCapabilityName(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="e.g., Process refunds, Answer billing questions"
              />
            </div>

            <div>
              <Label htmlFor="category" className="text-tv-text-secondary">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                  <SelectItem value="billing">Billing</SelectItem>
                  <SelectItem value="technical">Technical</SelectItem>
                  <SelectItem value="account">Account</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="description" className="text-tv-text-secondary">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="Describe what this capability covers..."
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="limitations" className="text-tv-text-secondary">Limitations (comma-separated)</Label>
              <Input
                id="limitations"
                value={limitations}
                onChange={(e) => setLimitations(e.target.value)}
                className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                placeholder="e.g., Only for recent invoices, Within 30 days, Up to $100"
              />
            </div>

            <div className="space-y-3 border-t border-tv-border pt-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="can_handle"
                  checked={canHandle}
                  onCheckedChange={(checked) => setCanHandle(!!checked)}
                />
                <Label htmlFor="can_handle" className="text-tv-text-secondary">AI can handle this</Label>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="requires_verification"
                  checked={requiresVerification}
                  onCheckedChange={(checked) => setRequiresVerification(!!checked)}
                />
                <Label htmlFor="requires_verification" className="text-tv-text-secondary">Requires human verification</Label>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="auto_escalate"
                  checked={autoEscalate}
                  onCheckedChange={(checked) => setAutoEscalate(!!checked)}
                />
                <Label htmlFor="auto_escalate" className="text-tv-text-secondary">Always escalate to human</Label>
              </div>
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
            disabled={saving || !capabilityName.trim()}
            className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
          >
            {saving ? 'Saving...' : 'Save Capability'}
          </Button>
        </div>
      </div>
    </div>
  )
}

