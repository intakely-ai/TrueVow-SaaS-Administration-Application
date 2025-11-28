'use client'

import { useState, useEffect } from 'react'
import { X, Save, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'

interface EscalationTier {
  tier: number
  time_minutes: number
  escalate_to: 'team' | 'cs_rep' | 'senior_manager' | 'senior_management'
  notification_channels: string[]
}

interface SLAPolicy {
  policy_id?: string
  policy_name: string
  priority_level: 'P1' | 'P2' | 'P3' | 'P4'
  first_response_sla_minutes: number
  resolution_sla_hours?: number
  escalation_tiers: EscalationTier[]
  business_hours_enabled: boolean
  business_hours_start: string
  business_hours_end: string
  business_days: number[]
  timezone: string
}

interface SLAPolicyEditorProps {
  policy?: SLAPolicy | null
  onClose: () => void
  onSave: () => void
}

export default function SLAPolicyEditor({ policy, onClose, onSave }: SLAPolicyEditorProps) {
  const [policyName, setPolicyName] = useState(policy?.policy_name || '')
  const [priorityLevel, setPriorityLevel] = useState<'P1' | 'P2' | 'P3' | 'P4'>(policy?.priority_level || 'P3')
  const [firstResponseMinutes, setFirstResponseMinutes] = useState(policy?.first_response_sla_minutes || 240)
  const [resolutionHours, setResolutionHours] = useState(policy?.resolution_sla_hours || undefined)
  const [escalationTiers, setEscalationTiers] = useState<EscalationTier[]>(
    policy?.escalation_tiers || [
      { tier: 1, time_minutes: 30, escalate_to: 'team', notification_channels: ['email', 'slack'] },
      { tier: 2, time_minutes: 60, escalate_to: 'cs_rep', notification_channels: ['email', 'slack', 'sms'] },
      { tier: 3, time_minutes: 90, escalate_to: 'senior_manager', notification_channels: ['email', 'slack', 'sms'] },
      { tier: 4, time_minutes: 180, escalate_to: 'senior_management', notification_channels: ['email', 'slack', 'sms'] },
    ]
  )
  const [businessHoursEnabled, setBusinessHoursEnabled] = useState(policy?.business_hours_enabled !== false)
  const [businessHoursStart, setBusinessHoursStart] = useState(policy?.business_hours_start || '09:00')
  const [businessHoursEnd, setBusinessHoursEnd] = useState(policy?.business_hours_end || '17:00')
  const [businessDays, setBusinessDays] = useState<number[]>(policy?.business_days || [1, 2, 3, 4, 5])
  const [timezone, setTimezone] = useState(policy?.timezone || 'UTC')
  const [saving, setSaving] = useState(false)

  const daysOfWeek = [
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' },
    { value: 0, label: 'Sunday' },
  ]

  function addEscalationTier() {
    const nextTier = escalationTiers.length + 1
    setEscalationTiers([
      ...escalationTiers,
      {
        tier: nextTier,
        time_minutes: escalationTiers[escalationTiers.length - 1]?.time_minutes + 30 || 30,
        escalate_to: 'team',
        notification_channels: ['email'],
      },
    ])
  }

  function removeEscalationTier(index: number) {
    setEscalationTiers(escalationTiers.filter((_, i) => i !== index).map((tier, i) => ({ ...tier, tier: i + 1 })))
  }

  function updateEscalationTier(index: number, updates: Partial<EscalationTier>) {
    const updated = [...escalationTiers]
    updated[index] = { ...updated[index], ...updates }
    setEscalationTiers(updated)
  }

  function toggleBusinessDay(day: number) {
    if (businessDays.includes(day)) {
      setBusinessDays(businessDays.filter(d => d !== day))
    } else {
      setBusinessDays([...businessDays, day].sort())
    }
  }

  async function handleSave() {
    if (!policyName.trim()) {
      alert('Policy name is required')
      return
    }

    if (escalationTiers.length === 0) {
      alert('At least one escalation tier is required')
      return
    }

    setSaving(true)
    try {
      const url = policy?.policy_id
        ? `/api/v1/support/sla/policies/${policy.policy_id}`
        : '/api/v1/support/sla/policies'

      const method = policy?.policy_id ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policy_name: policyName,
          priority_level: priorityLevel,
          first_response_sla_minutes: firstResponseMinutes,
          resolution_sla_hours: resolutionHours || null,
          escalation_tiers: escalationTiers,
          business_hours_enabled: businessHoursEnabled,
          business_hours_start: businessHoursStart + ':00',
          business_hours_end: businessHoursEnd + ':00',
          business_days: businessDays,
          timezone,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save policy')
      }

      onSave()
    } catch (error: any) {
      console.error('Error saving policy:', error)
      alert('Failed to save policy: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-tv-bg-primary rounded-lg border border-tv-border w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-tv-border">
          <h2 className="text-lg font-semibold text-tv-text-primary">
            {policy ? 'Edit SLA Policy' : 'Create SLA Policy'}
          </h2>
          <button onClick={onClose} className="text-tv-text-secondary hover:text-tv-text-primary">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="policy_name" className="text-tv-text-secondary">Policy Name</Label>
                <Input
                  id="policy_name"
                  value={policyName}
                  onChange={(e) => setPolicyName(e.target.value)}
                  className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                  placeholder="e.g., P1 Critical Policy"
                />
              </div>
              <div>
                <Label htmlFor="priority_level" className="text-tv-text-secondary">Priority Level</Label>
                <Select value={priorityLevel} onValueChange={(val: any) => setPriorityLevel(val)}>
                  <SelectTrigger className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                    <SelectItem value="P1">P1 - Critical (30 min)</SelectItem>
                    <SelectItem value="P2">P2 - High (2 hours)</SelectItem>
                    <SelectItem value="P3">P3 - Medium (4 hours)</SelectItem>
                    <SelectItem value="P4">P4 - Low (24 hours)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* SLA Times */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_response" className="text-tv-text-secondary">First Response SLA (minutes)</Label>
                <Input
                  id="first_response"
                  type="number"
                  value={firstResponseMinutes}
                  onChange={(e) => setFirstResponseMinutes(parseInt(e.target.value) || 0)}
                  className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                />
              </div>
              <div>
                <Label htmlFor="resolution" className="text-tv-text-secondary">Resolution SLA (hours, optional)</Label>
                <Input
                  id="resolution"
                  type="number"
                  value={resolutionHours || ''}
                  onChange={(e) => setResolutionHours(e.target.value ? parseInt(e.target.value) : undefined)}
                  className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                  placeholder="Optional"
                />
              </div>
            </div>

            {/* Escalation Tiers */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="text-tv-text-secondary">Escalation Tiers</Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addEscalationTier}
                  className="border-tv-border text-tv-text-secondary hover:bg-tv-bg-primary"
                >
                  <Plus className="h-3 w-3 mr-1" /> Add Tier
                </Button>
              </div>
              <div className="space-y-3">
                {escalationTiers.map((tier, index) => (
                  <div key={index} className="p-3 rounded-lg border border-tv-border bg-tv-bg-secondary">
                    <div className="grid grid-cols-4 gap-3">
                      <div>
                        <Label className="text-xs text-tv-text-secondary">Tier {tier.tier} - Time (min)</Label>
                        <Input
                          type="number"
                          value={tier.time_minutes}
                          onChange={(e) => updateEscalationTier(index, { time_minutes: parseInt(e.target.value) || 0 })}
                          className="mt-1 bg-tv-bg-primary border-tv-border text-tv-text-primary text-sm"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-tv-text-secondary">Escalate To</Label>
                        <Select
                          value={tier.escalate_to}
                          onValueChange={(val: any) => updateEscalationTier(index, { escalate_to: val })}
                        >
                          <SelectTrigger className="mt-1 bg-tv-bg-primary border-tv-border text-tv-text-primary text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-tv-bg-primary border-tv-border text-tv-text-primary">
                            <SelectItem value="team">Assigned Team</SelectItem>
                            <SelectItem value="cs_rep">CS Rep On Duty</SelectItem>
                            <SelectItem value="senior_manager">Senior Manager</SelectItem>
                            <SelectItem value="senior_management">Senior Management</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2">
                        <Label className="text-xs text-tv-text-secondary mb-1 block">Notification Channels</Label>
                        <div className="flex gap-2 mt-1">
                          {['email', 'slack', 'sms'].map((channel) => (
                            <label key={channel} className="flex items-center gap-1 text-xs text-tv-text-secondary">
                              <input
                                type="checkbox"
                                checked={tier.notification_channels.includes(channel)}
                                onChange={(e) => {
                                  const channels = e.target.checked
                                    ? [...tier.notification_channels, channel]
                                    : tier.notification_channels.filter(c => c !== channel)
                                  updateEscalationTier(index, { notification_channels: channels })
                                }}
                                className="rounded border-tv-border"
                              />
                              {channel}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                    {escalationTiers.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeEscalationTier(index)}
                        className="mt-2 text-red-500 hover:text-red-400"
                      >
                        <Trash2 className="h-3 w-3 mr-1" /> Remove
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Business Hours */}
            <div className="border-t border-tv-border pt-4">
              <div className="flex items-center gap-2 mb-4">
                <Checkbox
                  id="business_hours"
                  checked={businessHoursEnabled}
                  onCheckedChange={(checked) => setBusinessHoursEnabled(!!checked)}
                />
                <Label htmlFor="business_hours" className="text-tv-text-secondary">Enable Business Hours</Label>
              </div>
              {businessHoursEnabled && (
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-tv-text-secondary">Start Time</Label>
                    <Input
                      type="time"
                      value={businessHoursStart}
                      onChange={(e) => setBusinessHoursStart(e.target.value)}
                      className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                    />
                  </div>
                  <div>
                    <Label className="text-tv-text-secondary">End Time</Label>
                    <Input
                      type="time"
                      value={businessHoursEnd}
                      onChange={(e) => setBusinessHoursEnd(e.target.value)}
                      className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                    />
                  </div>
                  <div>
                    <Label className="text-tv-text-secondary">Timezone</Label>
                    <Input
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="mt-1 bg-tv-bg-secondary border-tv-border text-tv-text-primary"
                      placeholder="UTC"
                    />
                  </div>
                </div>
              )}
              {businessHoursEnabled && (
                <div className="mt-4">
                  <Label className="text-tv-text-secondary mb-2 block">Business Days</Label>
                  <div className="flex flex-wrap gap-2">
                    {daysOfWeek.map((day) => (
                      <label
                        key={day.value}
                        className="flex items-center gap-2 rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 cursor-pointer hover:bg-tv-bg-primary"
                      >
                        <input
                          type="checkbox"
                          checked={businessDays.includes(day.value)}
                          onChange={() => toggleBusinessDay(day.value)}
                          className="rounded border-tv-border"
                        />
                        <span className="text-sm text-tv-text-primary">{day.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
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
            disabled={saving || !policyName.trim() || escalationTiers.length === 0}
            className="bg-tv-accent-primary hover:bg-tv-accent-primary/90"
          >
            {saving ? 'Saving...' : 'Save Policy'}
          </Button>
        </div>
      </div>
    </div>
  )
}

