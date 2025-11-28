'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface EmailConfig {
  provider: 'sendgrid' | 'smtp' | 'ses'
  apiKey?: string
  smtpHost?: string
  smtpPort?: number
  smtpUsername?: string
  smtpPassword?: string
  fromEmail: string
  fromName: string
  status: 'configured' | 'not_configured' | 'error'
  lastTest?: string
  testResult?: 'success' | 'failed'
}

export default function EmailIntegrationPage() {
  // TODO: Get tenant_id from context/auth
  const [tenantId] = useState<string>('current-tenant-id')
  const [showApiKey, setShowApiKey] = useState(false)
  const [emailConfig, setEmailConfig] = useState<EmailConfig>({
    provider: 'sendgrid',
    fromEmail: 'noreply@truevow.com',
    fromName: 'TrueVow',
    status: 'not_configured',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [smtpConfig, setSmtpConfig] = useState({
    smtpHost: '',
    smtpPort: 587,
    smtpUsername: '',
    smtpPassword: '',
    smtpEncryption: 'tls' as 'tls' | 'ssl' | 'none',
  })
  const [sesConfig, setSesConfig] = useState({
    accessKeyId: '',
    secretAccessKey: '',
    region: 'us-east-1',
  })

  // Fetch email configuration
  useEffect(() => {
    async function fetchEmailConfig() {
      try {
        setLoading(true)
        const response = await fetch(`/api/v1/integrations/email?tenant_id=${tenantId}`)
        if (!response.ok) throw new Error('Failed to fetch email config')
        const data = await response.json()
        setEmailConfig({
          provider: data.provider || 'sendgrid',
          apiKey: data.apiKey,
          smtpHost: data.smtpHost,
          smtpPort: data.smtpPort,
          smtpUsername: data.smtpUsername,
          fromEmail: data.fromEmail || 'noreply@truevow.com',
          fromName: data.fromName || 'TrueVow',
          status: data.status || 'not_configured',
          lastTest: data.lastTest,
          testResult: data.testResult,
        })
        if (data.smtpHost) {
          setSmtpConfig({
            smtpHost: data.smtpHost || '',
            smtpPort: data.smtpPort || 587,
            smtpUsername: data.smtpUsername || '',
            smtpPassword: '',
            smtpEncryption: 'tls',
          })
        }
      } catch (error: any) {
        console.error('Error fetching email config:', error)
      } finally {
        setLoading(false)
      }
    }

    if (tenantId && tenantId !== 'current-tenant-id') {
      fetchEmailConfig()
    } else {
      setLoading(false)
    }
  }, [tenantId])

  // Save configuration
  async function handleSave() {
    try {
      setSaving(true)
      const payload: any = {
        tenant_id: tenantId,
        provider: emailConfig.provider,
        fromEmail: emailConfig.fromEmail,
        fromName: emailConfig.fromName,
      }

      if (emailConfig.provider === 'sendgrid' && emailConfig.apiKey) {
        payload.apiKey = emailConfig.apiKey
      } else if (emailConfig.provider === 'smtp') {
        payload.smtpHost = smtpConfig.smtpHost
        payload.smtpPort = smtpConfig.smtpPort
        payload.smtpUsername = smtpConfig.smtpUsername
        payload.smtpPassword = smtpConfig.smtpPassword
      } else if (emailConfig.provider === 'ses') {
        payload.apiKey = sesConfig.accessKeyId
        payload.smtpUsername = sesConfig.secretAccessKey
      }

      const response = await fetch('/api/v1/integrations/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save configuration')
      }

      const data = await response.json()
      setEmailConfig(prev => ({ ...prev, status: 'configured' }))
      console.log('Email configuration saved successfully')
    } catch (error: any) {
      console.error('Error saving email config:', error)
      alert('Failed to save configuration: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  // Test connection
  async function handleTest() {
    try {
      setTesting(true)
      const response = await fetch('/api/v1/integrations/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tenantId,
          provider: emailConfig.provider,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Test failed')
      }

      const data = await response.json()
      setEmailConfig(prev => ({
        ...prev,
        lastTest: data.lastTest,
        testResult: data.success ? 'success' : 'failed',
        status: data.success ? 'configured' : 'error',
      }))
    } catch (error: any) {
      console.error('Error testing email connection:', error)
      setEmailConfig(prev => ({
        ...prev,
        testResult: 'failed',
        status: 'error',
      }))
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/tools" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Tools
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Email Integration</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Email Integration</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Configure SendGrid, SMTP, or AWS SES for transactional and marketing emails.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleTest}
            disabled={testing || loading}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary disabled:opacity-50"
          >
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
        </div>
      </div>

      {/* Provider Selection */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">Email Provider</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {['sendgrid', 'smtp', 'ses'].map((provider) => {
            const isSelected = emailConfig.provider === provider
            const providerLabel =
              provider === 'sendgrid'
                ? 'SendGrid'
                : provider === 'smtp'
                ? 'SMTP'
                : 'AWS SES'
            return (
              <button
                key={provider}
                onClick={() => setEmailConfig((prev) => ({ ...prev, provider: provider as EmailConfig['provider'] }))}
                className={`rounded-lg border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-tv-accent-primary bg-tv-accent-primary/10'
                    : 'border-tv-border bg-tv-bg-primary hover:bg-tv-bg-secondary'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-tv-text-primary">{providerLabel}</span>
                  {isSelected && (
                    <span className="inline-flex rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] font-semibold text-emerald-300">
                      Active
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* SendGrid Configuration */}
      {emailConfig.provider === 'sendgrid' && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">SendGrid Configuration</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-tv-text-secondary">API Key</label>
              <div className="flex gap-2">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={emailConfig.apiKey || ''}
                  onChange={(e) => setEmailConfig((prev) => ({ ...prev, apiKey: e.target.value }))}
                  className="flex-1 rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
                <button
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                >
                  {showApiKey ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-tv-text-secondary">From Email</label>
              <input
                type="email"
                  value={emailConfig.fromEmail}
                  onChange={(e) => setEmailConfig((prev) => ({ ...prev, fromEmail: e.target.value }))}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-tv-text-secondary">From Name</label>
              <input
                type="text"
                  value={emailConfig.fromName}
                  onChange={(e) => setEmailConfig((prev) => ({ ...prev, fromName: e.target.value }))}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            {emailConfig.lastTest && (
              <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-tv-text-primary">Last Test</p>
                    <p className="text-[11px] text-tv-text-secondary">
                      {new Date(emailConfig.lastTest).toLocaleString()}
                    </p>
                  </div>
                  {emailConfig.testResult === 'success' ? (
                    <span className="inline-flex rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] font-semibold text-emerald-300">
                      Success
                    </span>
                  ) : (
                    <span className="inline-flex rounded-pill bg-red-500/10 px-2 py-[2px] text-[10px] font-semibold text-red-300">
                      Failed
                    </span>
                  )}
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={saving || loading}
                className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Configuration'}
              </button>
              <button
                onClick={handleTest}
                disabled={testing || loading}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SMTP Configuration */}
      {emailConfig.provider === 'smtp' && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">SMTP Configuration</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-tv-text-secondary">SMTP Host</label>
                <input
                  type="text"
                  value={smtpConfig.smtpHost}
                  onChange={(e) => setSmtpConfig((prev) => ({ ...prev, smtpHost: e.target.value }))}
                  placeholder="smtp.gmail.com"
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-tv-text-secondary">SMTP Port</label>
                <input
                  type="number"
                  value={smtpConfig.smtpPort}
                  onChange={(e) =>
                    setSmtpConfig((prev) => ({ ...prev, smtpPort: parseInt(e.target.value) || 587 }))
                  }
                  placeholder="587"
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-tv-text-secondary">SMTP Username</label>
                <input
                  type="text"
                  value={smtpConfig.smtpUsername}
                  onChange={(e) => setSmtpConfig((prev) => ({ ...prev, smtpUsername: e.target.value }))}
                  placeholder="your-email@example.com"
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-tv-text-secondary">SMTP Password</label>
                <input
                  type="password"
                  value={smtpConfig.smtpPassword}
                  onChange={(e) => setSmtpConfig((prev) => ({ ...prev, smtpPassword: e.target.value }))}
                  placeholder="Enter SMTP password"
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Encryption</label>
                <select
                  value={smtpConfig.smtpEncryption}
                  onChange={(e) =>
                    setSmtpConfig((prev) => ({
                      ...prev,
                      smtpEncryption: e.target.value as 'tls' | 'ssl' | 'none',
                    }))
                  }
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="tls">TLS (Recommended)</option>
                  <option value="ssl">SSL</option>
                  <option value="none">None</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-tv-text-secondary">From Email</label>
              <input
                type="email"
                value={emailConfig.fromEmail}
                onChange={(e) => setEmailConfig((prev) => ({ ...prev, fromEmail: e.target.value }))}
                className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-tv-text-secondary">From Name</label>
              <input
                type="text"
                value={emailConfig.fromName}
                onChange={(e) => setEmailConfig((prev) => ({ ...prev, fromName: e.target.value }))}
                className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={saving || loading}
                className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Configuration'}
              </button>
              <button
                onClick={handleTest}
                disabled={testing || loading}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AWS SES Configuration */}
      {emailConfig.provider === 'ses' && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="mb-4 text-lg font-semibold text-tv-text-primary">AWS SES Configuration</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Access Key ID</label>
                <input
                  type="text"
                  value={sesConfig.accessKeyId}
                  onChange={(e) => setSesConfig((prev) => ({ ...prev, accessKeyId: e.target.value }))}
                  placeholder="AKIAIOSFODNN7EXAMPLE"
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Secret Access Key</label>
                <div className="flex gap-2">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={sesConfig.secretAccessKey}
                    onChange={(e) => setSesConfig((prev) => ({ ...prev, secretAccessKey: e.target.value }))}
                    placeholder="Enter secret access key"
                    className="flex-1 rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                  <button
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    {showApiKey ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-tv-text-secondary">AWS Region</label>
                <select
                  value={sesConfig.region}
                  onChange={(e) => setSesConfig((prev) => ({ ...prev, region: e.target.value }))}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="us-east-1">US East (N. Virginia)</option>
                  <option value="us-east-2">US East (Ohio)</option>
                  <option value="us-west-1">US West (N. California)</option>
                  <option value="us-west-2">US West (Oregon)</option>
                  <option value="eu-west-1">Europe (Ireland)</option>
                  <option value="eu-central-1">Europe (Frankfurt)</option>
                  <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-tv-text-secondary">From Email</label>
              <input
                type="email"
                value={emailConfig.fromEmail}
                onChange={(e) => setEmailConfig((prev) => ({ ...prev, fromEmail: e.target.value }))}
                className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                Must be verified in AWS SES before sending emails
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-tv-text-secondary">From Name</label>
              <input
                type="text"
                value={emailConfig.fromName}
                onChange={(e) => setEmailConfig((prev) => ({ ...prev, fromName: e.target.value }))}
                className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={saving || loading}
                className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Configuration'}
              </button>
              <button
                onClick={handleTest}
                disabled={testing || loading}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary disabled:opacity-50"
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

