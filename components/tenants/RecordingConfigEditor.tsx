'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, CheckCircle2, Upload, FileText, Calendar } from 'lucide-react'

interface RecordingConfig {
  config_id?: string
  tenant_id: string
  recording_enabled: boolean
  consent_provided: boolean
  consent_document_url?: string
  consent_signed_date?: string
  consent_signed_by?: string
  consent_signed_email?: string
  record_phone_calls: boolean
  record_video_calls: boolean
  record_email_threads: boolean
  record_chat_conversations: boolean
  retention_days: number
  grace_period_hours: number
}

interface RecordingConfigEditorProps {
  tenantId: string
  onSave?: () => void
}

export default function RecordingConfigEditor({ tenantId, onSave }: RecordingConfigEditorProps) {
  const [config, setConfig] = useState<RecordingConfig>({
    tenant_id: tenantId,
    recording_enabled: false,
    consent_provided: false,
    record_phone_calls: true,
    record_video_calls: true,
    record_email_threads: false,
    record_chat_conversations: true,
    retention_days: 7,
    grace_period_hours: 48,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    loadConfig()
  }, [tenantId])

  async function loadConfig() {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(`/api/v1/tenants/${tenantId}/recording-config`)
      if (res.ok) {
        const data = await res.json()
        setConfig(data)
      } else {
        // Config doesn't exist yet, use defaults
        setConfig({
          tenant_id: tenantId,
          recording_enabled: false,
          consent_provided: false,
          record_phone_calls: true,
          record_video_calls: true,
          record_email_threads: false,
          record_chat_conversations: true,
          retention_days: 7,
          grace_period_hours: 48,
        })
      }
    } catch (err: any) {
      console.error('Error loading config:', err)
      setError(err.message || 'Failed to load recording configuration')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    try {
      setSaving(true)
      setError(null)
      setSuccess(false)

      // Validate required fields if enabling recording
      if (config.recording_enabled && !config.consent_provided) {
        setError('Written consent is required before enabling recording')
        setSaving(false)
        return
      }

      if (config.recording_enabled && !config.consent_document_url) {
        setError('Consent document URL is required')
        setSaving(false)
        return
      }

      const res = await fetch(`/api/v1/tenants/${tenantId}/recording-config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to save configuration')
      }

      const savedConfig = await res.json()
      setConfig(savedConfig)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)

      if (onSave) {
        onSave()
      }
    } catch (err: any) {
      console.error('Error saving config:', err)
      setError(err.message || 'Failed to save recording configuration')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <Card className="bg-tv-bg-secondary border-tv-border">
        <CardContent className="p-6">
          <p className="text-sm text-tv-text-secondary">Loading recording configuration...</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Main Toggle */}
      <Card className="bg-tv-bg-secondary border-tv-border">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-tv-text-primary">
            Interaction Recording
          </CardTitle>
          <CardDescription className="text-tv-text-secondary">
            Record TrueVow ↔ Law Firm interactions (calls, chats, meetings) for quality assurance
            and training. Recordings are retained for 7 days with export capability.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="recording-enabled" className="text-tv-text-primary font-medium">
                Enable Recording
              </Label>
              <p className="text-xs text-tv-text-secondary mt-1">
                OFF by default. Requires written consent to enable.
              </p>
            </div>
            <Switch
              id="recording-enabled"
              checked={config.recording_enabled}
              onCheckedChange={(checked) => {
                setConfig({ ...config, recording_enabled: checked })
                if (!checked) {
                  // Reset consent when disabling
                  setConfig({
                    ...config,
                    recording_enabled: false,
                    consent_provided: false,
                    consent_document_url: undefined,
                    consent_signed_date: undefined,
                    consent_signed_by: undefined,
                    consent_signed_email: undefined,
                  })
                }
              }}
            />
          </div>

          {config.recording_enabled && (
            <Alert className="bg-blue-500/10 border-blue-500/20">
              <CheckCircle2 className="h-4 w-4 text-blue-500" />
              <AlertDescription className="text-sm text-tv-text-secondary">
                Recording is enabled. All interactions will be recorded and retained for 7 days.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Consent Section */}
      {config.recording_enabled && (
        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-tv-text-primary">
              Written Consent (Required)
            </CardTitle>
            <CardDescription className="text-tv-text-secondary">
              Written consent is required before recording can be enabled.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="consent-document-url" className="text-tv-text-primary">
                Consent Document URL *
              </Label>
              <Input
                id="consent-document-url"
                value={config.consent_document_url || ''}
                onChange={(e) =>
                  setConfig({ ...config, consent_document_url: e.target.value })
                }
                placeholder="https://example.com/consent-document.pdf"
                className="bg-tv-bg-primary border-tv-border text-tv-text-primary"
              />
              <p className="text-xs text-tv-text-secondary">
                Link to the signed consent document
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="consent-signed-by" className="text-tv-text-primary">
                  Signed By *
                </Label>
                <Input
                  id="consent-signed-by"
                  value={config.consent_signed_by || ''}
                  onChange={(e) =>
                    setConfig({ ...config, consent_signed_by: e.target.value })
                  }
                  placeholder="John Doe"
                  className="bg-tv-bg-primary border-tv-border text-tv-text-primary"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="consent-signed-email" className="text-tv-text-primary">
                  Signer Email *
                </Label>
                <Input
                  id="consent-signed-email"
                  type="email"
                  value={config.consent_signed_email || ''}
                  onChange={(e) =>
                    setConfig({ ...config, consent_signed_email: e.target.value })
                  }
                  placeholder="john@lawfirm.com"
                  className="bg-tv-bg-primary border-tv-border text-tv-text-primary"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="consent-signed-date" className="text-tv-text-primary">
                Consent Date *
              </Label>
              <Input
                id="consent-signed-date"
                type="date"
                value={
                  config.consent_signed_date
                    ? new Date(config.consent_signed_date).toISOString().split('T')[0]
                    : ''
                }
                onChange={(e) =>
                  setConfig({
                    ...config,
                    consent_signed_date: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                  })
                }
                className="bg-tv-bg-primary border-tv-border text-tv-text-primary"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="consent-provided"
                checked={config.consent_provided}
                onCheckedChange={(checked) =>
                  setConfig({ ...config, consent_provided: checked })
                }
              />
              <Label htmlFor="consent-provided" className="text-tv-text-primary">
                I confirm that written consent has been provided
              </Label>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recording Settings */}
      {config.recording_enabled && (
        <Card className="bg-tv-bg-secondary border-tv-border">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-tv-text-primary">
              Recording Settings
            </CardTitle>
            <CardDescription className="text-tv-text-secondary">
              Choose which interaction types to record
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="record-phone" className="text-tv-text-primary font-medium">
                  Phone Calls
                </Label>
                <p className="text-xs text-tv-text-secondary mt-1">
                  Record inbound and outbound phone calls
                </p>
              </div>
              <Switch
                id="record-phone"
                checked={config.record_phone_calls}
                onCheckedChange={(checked) =>
                  setConfig({ ...config, record_phone_calls: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="record-video" className="text-tv-text-primary font-medium">
                  Video Calls
                </Label>
                <p className="text-xs text-tv-text-secondary mt-1">
                  Record video meetings and consultations
                </p>
              </div>
              <Switch
                id="record-video"
                checked={config.record_video_calls}
                onCheckedChange={(checked) =>
                  setConfig({ ...config, record_video_calls: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="record-chat" className="text-tv-text-primary font-medium">
                  Chat Conversations
                </Label>
                <p className="text-xs text-tv-text-secondary mt-1">
                  Record chat and messaging interactions
                </p>
              </div>
              <Switch
                id="record-chat"
                checked={config.record_chat_conversations}
                onCheckedChange={(checked) =>
                  setConfig({ ...config, record_chat_conversations: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="record-email" className="text-tv-text-primary font-medium">
                  Email Threads
                </Label>
                <p className="text-xs text-tv-text-secondary mt-1">
                  Store email conversation threads (emails are already stored)
                </p>
              </div>
              <Switch
                id="record-email"
                checked={config.record_email_threads}
                onCheckedChange={(checked) =>
                  setConfig({ ...config, record_email_threads: checked })
                }
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Retention Info */}
      <Card className="bg-tv-bg-secondary border-tv-border">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-tv-text-primary">
            Retention Policy
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-tv-text-secondary">
            <Calendar className="h-4 w-4" />
            <span>
              <strong className="text-tv-text-primary">7 days</strong> retention period
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-tv-text-secondary">
            <FileText className="h-4 w-4" />
            <span>
              <strong className="text-tv-text-primary">48 hours</strong> grace period after
              expiration
            </span>
          </div>
          <p className="text-xs text-tv-text-secondary mt-2">
            Recordings are automatically deleted after 7 days. You'll receive reminders before
            deletion. Export any recordings you want to keep before they're deleted.
          </p>
        </CardContent>
      </Card>

      {/* Error/Success Messages */}
      {error && (
        <Alert variant="destructive" className="bg-red-500/10 border-red-500/20">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <AlertDescription className="text-sm text-red-500">{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="bg-green-500/10 border-green-500/20">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          <AlertDescription className="text-sm text-green-500">
            Recording configuration saved successfully
          </AlertDescription>
        </Alert>
      )}

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-tv-accent-primary hover:bg-tv-accent-primary/90 text-white"
        >
          {saving ? 'Saving...' : 'Save Configuration'}
        </Button>
      </div>
    </div>
  )
}

