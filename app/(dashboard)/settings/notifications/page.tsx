'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'

interface NotificationSettings {
  new_lead_emails: string[]
  booking_emails: string[]
  system_alert_emails: string[]
  payment_failed_emails: string[]
  trial_expiring_emails: string[]
  usage_limit_emails: string[]
  new_lead_sms_numbers: string[]
  booking_sms_numbers: string[]
  system_alert_sms_numbers: string[]
  payment_failed_sms_numbers: string[]
  notification_preferences: {
    email_enabled: boolean
    sms_enabled: boolean
    in_app_enabled: boolean
    quiet_hours_start?: string
    quiet_hours_end?: string
    quiet_hours_timezone?: string
  }
}

export default function NotificationsSettingsPage() {
  const searchParams = useSearchParams()
  const tenantId = searchParams.get('tenant_id')
  const [settings, setSettings] = useState<NotificationSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [newValue, setNewValue] = useState('')

  useEffect(() => {
    if (tenantId) {
      fetchSettings()
    } else {
      setLoading(false)
    }
  }, [tenantId])

  async function fetchSettings() {
    if (!tenantId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/settings/notifications`)
      if (!response.ok) throw new Error('Failed to fetch settings')
      const data = await response.json()
      setSettings(data.settings)
    } catch (error: any) {
      console.error('Error fetching notification settings:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!tenantId || !settings) return

    try {
      setSaving(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/settings/notifications`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to save settings')
      }

      alert('Settings saved successfully!')
      setEditingField(null)
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  function handleAddEmail(field: keyof NotificationSettings, email: string) {
    if (!settings || !email.trim()) return
    const emails = settings[field] as string[]
    if (!emails.includes(email.trim())) {
      setSettings({
        ...settings,
        [field]: [...emails, email.trim()],
      })
    }
    setNewValue('')
    setEditingField(null)
  }

  function handleRemoveEmail(field: keyof NotificationSettings, email: string) {
    if (!settings) return
    const emails = settings[field] as string[]
    setSettings({
      ...settings,
      [field]: emails.filter((e) => e !== email),
    })
  }

  function handleAddSMS(field: keyof NotificationSettings, number: string) {
    if (!settings || !number.trim()) return
    const numbers = settings[field] as string[]
    if (!numbers.includes(number.trim())) {
      setSettings({
        ...settings,
        [field]: [...numbers, number.trim()],
      })
    }
    setNewValue('')
    setEditingField(null)
  }

  function handleRemoveSMS(field: keyof NotificationSettings, number: string) {
    if (!settings) return
    const numbers = settings[field] as string[]
    setSettings({
      ...settings,
      [field]: numbers.filter((n) => n !== number),
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading settings...</p>
      </div>
    )
  }

  if (!tenantId) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Please select a tenant to configure notification settings</p>
        <a href="/tenants" className="mt-4 text-sm text-tv-accent-primary hover:underline">
          Go to Tenants →
        </a>
      </div>
    )
  }

  if (!settings) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Settings not found</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Notification Settings</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Configure email and SMS recipients for different event types.
        </p>
      </div>

      <div className="space-y-6">
        {/* New Lead Notifications */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">New Lead Notifications</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-tv-text-primary mb-2 block">Email Recipients</label>
              <div className="space-y-2">
                {settings.new_lead_emails.map((email) => (
                  <div key={email} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                    <span className="text-sm text-tv-text-primary">{email}</span>
                    <button
                      onClick={() => handleRemoveEmail('new_lead_emails', email)}
                      className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {editingField === 'new_lead_emails' ? (
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddEmail('new_lead_emails', newValue)
                        }
                      }}
                      placeholder="email@example.com"
                      className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleAddEmail('new_lead_emails', newValue)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setEditingField(null)
                        setNewValue('')
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('new_lead_emails')}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    + Add Email
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-tv-text-primary mb-2 block">SMS Recipients</label>
              <div className="space-y-2">
                {settings.new_lead_sms_numbers.map((number) => (
                  <div key={number} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                    <span className="text-sm text-tv-text-primary">{number}</span>
                    <button
                      onClick={() => handleRemoveSMS('new_lead_sms_numbers', number)}
                      className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {editingField === 'new_lead_sms' ? (
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddSMS('new_lead_sms_numbers', newValue)
                        }
                      }}
                      placeholder="+1234567890"
                      className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleAddSMS('new_lead_sms_numbers', newValue)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setEditingField(null)
                        setNewValue('')
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('new_lead_sms')}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    + Add SMS Number
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Booking Notifications */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Booking Notifications</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-tv-text-primary mb-2 block">Email Recipients</label>
              <div className="space-y-2">
                {settings.booking_emails.map((email) => (
                  <div key={email} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                    <span className="text-sm text-tv-text-primary">{email}</span>
                    <button
                      onClick={() => handleRemoveEmail('booking_emails', email)}
                      className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {editingField === 'booking_emails' ? (
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddEmail('booking_emails', newValue)
                        }
                      }}
                      placeholder="email@example.com"
                      className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleAddEmail('booking_emails', newValue)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setEditingField(null)
                        setNewValue('')
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('booking_emails')}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    + Add Email
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-tv-text-primary mb-2 block">SMS Recipients</label>
              <div className="space-y-2">
                {settings.booking_sms_numbers.map((number) => (
                  <div key={number} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                    <span className="text-sm text-tv-text-primary">{number}</span>
                    <button
                      onClick={() => handleRemoveSMS('booking_sms_numbers', number)}
                      className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {editingField === 'booking_sms' ? (
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddSMS('booking_sms_numbers', newValue)
                        }
                      }}
                      placeholder="+1234567890"
                      className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleAddSMS('booking_sms_numbers', newValue)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setEditingField(null)
                        setNewValue('')
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('booking_sms')}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    + Add SMS Number
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* System Alert Notifications */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">System Alert Notifications</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-tv-text-primary mb-2 block">Email Recipients</label>
              <div className="space-y-2">
                {settings.system_alert_emails.map((email) => (
                  <div key={email} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                    <span className="text-sm text-tv-text-primary">{email}</span>
                    <button
                      onClick={() => handleRemoveEmail('system_alert_emails', email)}
                      className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {editingField === 'system_alert_emails' ? (
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddEmail('system_alert_emails', newValue)
                        }
                      }}
                      placeholder="email@example.com"
                      className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleAddEmail('system_alert_emails', newValue)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setEditingField(null)
                        setNewValue('')
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('system_alert_emails')}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    + Add Email
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-tv-text-primary mb-2 block">SMS Recipients</label>
              <div className="space-y-2">
                {settings.system_alert_sms_numbers.map((number) => (
                  <div key={number} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                    <span className="text-sm text-tv-text-primary">{number}</span>
                    <button
                      onClick={() => handleRemoveSMS('system_alert_sms_numbers', number)}
                      className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {editingField === 'system_alert_sms' ? (
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddSMS('system_alert_sms_numbers', newValue)
                        }
                      }}
                      placeholder="+1234567890"
                      className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleAddSMS('system_alert_sms_numbers', newValue)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setEditingField(null)
                        setNewValue('')
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('system_alert_sms')}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    + Add SMS Number
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Payment Failed Notifications */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Payment Failed Notifications</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-tv-text-primary mb-2 block">Email Recipients</label>
              <div className="space-y-2">
                {settings.payment_failed_emails.map((email) => (
                  <div key={email} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                    <span className="text-sm text-tv-text-primary">{email}</span>
                    <button
                      onClick={() => handleRemoveEmail('payment_failed_emails', email)}
                      className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {editingField === 'payment_failed_emails' ? (
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddEmail('payment_failed_emails', newValue)
                        }
                      }}
                      placeholder="email@example.com"
                      className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleAddEmail('payment_failed_emails', newValue)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setEditingField(null)
                        setNewValue('')
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('payment_failed_emails')}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    + Add Email
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-tv-text-primary mb-2 block">SMS Recipients</label>
              <div className="space-y-2">
                {settings.payment_failed_sms_numbers.map((number) => (
                  <div key={number} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                    <span className="text-sm text-tv-text-primary">{number}</span>
                    <button
                      onClick={() => handleRemoveSMS('payment_failed_sms_numbers', number)}
                      className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {editingField === 'payment_failed_sms' ? (
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddSMS('payment_failed_sms_numbers', newValue)
                        }
                      }}
                      placeholder="+1234567890"
                      className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleAddSMS('payment_failed_sms_numbers', newValue)}
                      className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setEditingField(null)
                        setNewValue('')
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('payment_failed_sms')}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    + Add SMS Number
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Trial Expiring Notifications */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Trial Expiring Notifications</h2>
          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-2 block">Email Recipients</label>
            <div className="space-y-2">
              {settings.trial_expiring_emails.map((email) => (
                <div key={email} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                  <span className="text-sm text-tv-text-primary">{email}</span>
                  <button
                    onClick={() => handleRemoveEmail('trial_expiring_emails', email)}
                    className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {editingField === 'trial_expiring_emails' ? (
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleAddEmail('trial_expiring_emails', newValue)
                      }
                    }}
                    placeholder="email@example.com"
                    className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    autoFocus
                  />
                  <button
                    onClick={() => handleAddEmail('trial_expiring_emails', newValue)}
                    className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => {
                      setEditingField(null)
                      setNewValue('')
                    }}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditingField('trial_expiring_emails')}
                  className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                >
                  + Add Email
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Usage Limit Notifications */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Usage Limit Notifications</h2>
          <div>
            <label className="text-xs font-medium text-tv-text-primary mb-2 block">Email Recipients</label>
            <div className="space-y-2">
              {settings.usage_limit_emails.map((email) => (
                <div key={email} className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-2">
                  <span className="text-sm text-tv-text-primary">{email}</span>
                  <button
                    onClick={() => handleRemoveEmail('usage_limit_emails', email)}
                    className="text-xs text-tv-text-secondary hover:text-tv-accent-danger"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {editingField === 'usage_limit_emails' ? (
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleAddEmail('usage_limit_emails', newValue)
                      }
                    }}
                    placeholder="email@example.com"
                    className="flex-1 rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    autoFocus
                  />
                  <button
                    onClick={() => handleAddEmail('usage_limit_emails', newValue)}
                    className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => {
                      setEditingField(null)
                      setNewValue('')
                    }}
                    className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditingField('usage_limit_emails')}
                  className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                >
                  + Add Email
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Notification Preferences</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
              <div>
                <p className="text-sm font-medium text-tv-text-primary">Email Notifications</p>
                <p className="text-xs text-tv-text-secondary mt-1">Enable email delivery</p>
              </div>
              <button
                onClick={() => setSettings({
                  ...settings,
                  notification_preferences: {
                    ...settings.notification_preferences,
                    email_enabled: !settings.notification_preferences.email_enabled,
                  },
                })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.notification_preferences.email_enabled ? 'bg-emerald-500/20' : 'bg-tv-bg-primary'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  settings.notification_preferences.email_enabled ? 'translate-x-6 bg-emerald-300' : 'translate-x-1 bg-tv-text-secondary'
                }`} />
              </button>
            </div>
            <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
              <div>
                <p className="text-sm font-medium text-tv-text-primary">SMS Notifications</p>
                <p className="text-xs text-tv-text-secondary mt-1">Enable SMS delivery</p>
              </div>
              <button
                onClick={() => setSettings({
                  ...settings,
                  notification_preferences: {
                    ...settings.notification_preferences,
                    sms_enabled: !settings.notification_preferences.sms_enabled,
                  },
                })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.notification_preferences.sms_enabled ? 'bg-emerald-500/20' : 'bg-tv-bg-primary'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  settings.notification_preferences.sms_enabled ? 'translate-x-6 bg-emerald-300' : 'translate-x-1 bg-tv-text-secondary'
                }`} />
              </button>
            </div>
            <div className="flex items-center justify-between rounded-md border border-tv-border bg-tv-bg-primary p-3">
              <div>
                <p className="text-sm font-medium text-tv-text-primary">In-App Notifications</p>
                <p className="text-xs text-tv-text-secondary mt-1">Show notifications in dashboard</p>
              </div>
              <button
                onClick={() => setSettings({
                  ...settings,
                  notification_preferences: {
                    ...settings.notification_preferences,
                    in_app_enabled: !settings.notification_preferences.in_app_enabled,
                  },
                })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.notification_preferences.in_app_enabled ? 'bg-emerald-500/20' : 'bg-tv-bg-primary'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  settings.notification_preferences.in_app_enabled ? 'translate-x-6 bg-emerald-300' : 'translate-x-1 bg-tv-text-secondary'
                }`} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  )
}

