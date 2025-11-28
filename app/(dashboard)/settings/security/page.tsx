'use client'

import { useState, useEffect } from 'react'

interface SecuritySetting {
  id: string
  name: string
  description: string
  enabled: boolean
  value?: string
}

export default function SecuritySettingsPage() {
  const [settings, setSettings] = useState<SecuritySetting[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  async function fetchSettings() {
    try {
      setLoading(true)
      // TODO: Replace with actual API call
      // Mock data for now
      setSettings([
        {
          id: 'mfa',
          name: 'Multi-Factor Authentication',
          description: 'Require MFA for all admin users',
          enabled: true,
        },
        {
          id: 'ip_whitelist',
          name: 'IP Whitelist',
          description: 'Restrict access to specific IP addresses',
          enabled: false,
        },
        {
          id: 'session_timeout',
          name: 'Session Timeout',
          description: 'Automatically log out inactive sessions',
          enabled: true,
          value: '30',
        },
        {
          id: 'password_policy',
          name: 'Password Policy',
          description: 'Enforce strong password requirements',
          enabled: true,
        },
        {
          id: 'audit_logging',
          name: 'Audit Logging',
          description: 'Log all administrative actions',
          enabled: true,
        },
        {
          id: 'api_rate_limit',
          name: 'API Rate Limiting',
          description: 'Limit API requests per minute',
          enabled: true,
          value: '100',
        },
      ])
    } catch (error: any) {
      console.error('Error fetching security settings:', error)
      setSettings([])
    } finally {
      setLoading(false)
    }
  }

  async function handleToggle(settingId: string, enabled: boolean) {
    try {
      setSaving(true)
      // TODO: Implement API call to update setting
      setSettings((prev) =>
        prev.map((s) => (s.id === settingId ? { ...s, enabled } : s))
      )
      await new Promise((resolve) => setTimeout(resolve, 500)) // Simulate API call
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  async function handleSave() {
    try {
      setSaving(true)
      // TODO: Implement API call to save all settings
      await new Promise((resolve) => setTimeout(resolve, 1000)) // Simulate API call
      alert('Security settings saved successfully!')
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading security settings...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Security Settings</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Configure security policies and access controls for the SaaS Admin platform.
        </p>
      </div>

      {/* Security Settings */}
      <div className="space-y-3">
        {settings.map((setting) => (
          <div
            key={setting.id}
            className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-tv-text-primary">{setting.name}</h3>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={setting.enabled}
                      onChange={(e) => handleToggle(setting.id, e.target.checked)}
                      className="sr-only peer"
                      disabled={saving}
                    />
                    <div className="w-11 h-6 bg-tv-bg-primary peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-tv-accent-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-tv-accent-primary"></div>
                  </label>
                </div>
                <p className="mt-1 text-sm text-tv-text-secondary">{setting.description}</p>
                {setting.value !== undefined && setting.enabled && (
                  <div className="mt-3">
                    <input
                      type="text"
                      value={setting.value}
                      onChange={(e) =>
                        setSettings((prev) =>
                          prev.map((s) =>
                            s.id === setting.id ? { ...s, value: e.target.value } : s
                          )
                        )
                      }
                      className="w-32 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>
    </div>
  )
}


