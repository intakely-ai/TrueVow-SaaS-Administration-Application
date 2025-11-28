'use client'

import { useState, useEffect } from 'react'

interface TenantSettings {
  // Profile
  firmName: string
  logoUrl: string
  address: string
  barNumber: string
  practiceAreas: string[]
  timezone: string
  defaultLanguage: 'en' | 'es'
  // Integrations
  twilioSid: string
  twilioAuthToken: string
  primaryPhoneNumber: string
  clioApiKey: string
  googleCalendarConnected: boolean
  enabledChannels: ('phone' | 'web_chat' | 'web_voice' | 'sms')[]
  // Compliance
  tcpaConsentText: string
  hipaaRedactionEnabled: boolean
  uplDisclaimerText: string
  engagementLetterUrl: string
  llmEnabled: false
  // Voice & AI
  voicePreference: 'benjamin' | 'carmelo'
  vadSensitivity: 'low' | 'medium' | 'high'
  // Notifications
  newLeadEmails: string[]
  bookingEmails: string[]
  systemAlertEmails: string[]
  newLeadSmsNumbers: string[]
  notifications: {
    recipients: {
      id: string
      name: string
      role: string
      email: string
      smsEnabled: boolean
      emailEnabled: boolean
      webEnabled: boolean
      active: boolean
    }[]
    rules: {
      qualifiedLead: {
        enabled: boolean
        recipientIds: string[]
        channels: ('email' | 'sms' | 'web')[]
      }
      errorRateAlert: {
        enabled: boolean
        thresholdPercent: number
        windowMinutes: number
        recipientIds: string[]
      }
      droppedCall: {
        enabled: boolean
        recipientIds: string[]
        channels: ('email' | 'sms')[]
      }
      bookingCreated: {
        enabled: boolean
        recipientIds: string[]
        channels: ('email' | 'sms')[]
      }
      atRiskTenant: {
        enabled: boolean
        recipientIds: string[]
        channels: ('email' | 'sms')[]
      }
      complianceConsentExpired: {
        enabled: true
        recipientIds: string[]
        channels: ('email' | 'sms')[]
      }
    }
  }
  // Billing
  planName: 'Free Trial' | 'Basic' | 'Pro' | 'Enterprise'
  planStatus: 'active' | 'trialing' | 'past_due'
  actualPriceMonthly: number
  currentPeriodStart: string
  currentPeriodEnd: string
  callsThisMonth: number
  bookingsThisMonth: number
  totalCallsLimit: number
  modules: {
    intake: boolean
    draft: boolean
    settle: boolean
    connect: boolean
  }
}

const TENANT_SETTINGS: TenantSettings = {
  firmName: 'Oakwood Injury Law',
  logoUrl: '',
  address: '1234 Elm Street, Suite 500, Los Angeles, CA 90001',
  barNumber: 'CA-123456',
  practiceAreas: ['Personal injury', 'Motor vehicle accidents'],
  timezone: 'America/Los_Angeles',
  defaultLanguage: 'en',
  twilioSid: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  twilioAuthToken: '••••••••••••••••••••',
  primaryPhoneNumber: '+1 (555) 000-1234',
  clioApiKey: '',
  googleCalendarConnected: false,
  enabledChannels: ['phone', 'web_chat', 'web_voice'],
  tcpaConsentText:
    'By providing your phone number, you consent to automated calls/texts for intake purposes. Message/data rates may apply. Reply STOP to opt out.',
  hipaaRedactionEnabled: true,
  uplDisclaimerText:
    'I cannot provide legal advice — only a licensed attorney can. This intake call is for information gathering only.',
  engagementLetterUrl: '',
  llmEnabled: false,
  voicePreference: 'benjamin',
  vadSensitivity: 'medium',
  newLeadEmails: ['intake@oakwoodinjury.com', 'partners@oakwoodinjury.com'],
  bookingEmails: ['calendar@oakwoodinjury.com'],
  systemAlertEmails: ['ops@truevow.law'],
  newLeadSmsNumbers: ['+1 (555) 000-5678'],
  notifications: {
    recipients: [
      {
        id: 'recipient-primary',
        name: 'Primary contact',
        role: 'Managing partner',
        email: 'intake@oakwoodinjury.com',
        smsEnabled: true,
        emailEnabled: true,
        webEnabled: false,
        active: true,
      },
      {
        id: 'recipient-ops',
        name: 'Ops lead',
        role: 'Operations',
        email: 'ops@oakwoodinjury.com',
        smsEnabled: true,
        emailEnabled: true,
        webEnabled: false,
        active: true,
      },
      {
        id: 'recipient-billing',
        name: 'Billing admin',
        role: 'Finance',
        email: 'billing@oakwoodinjury.com',
        smsEnabled: false,
        emailEnabled: true,
        webEnabled: false,
        active: true,
      },
    ],
    rules: {
      qualifiedLead: {
        enabled: true,
        recipientIds: ['recipient-primary', 'recipient-ops'],
        channels: ['email'],
      },
      errorRateAlert: {
        enabled: false,
        thresholdPercent: 5,
        windowMinutes: 10,
        recipientIds: ['recipient-ops'],
      },
      droppedCall: {
        enabled: false,
        recipientIds: ['recipient-ops'],
        channels: ['email'],
      },
      bookingCreated: {
        enabled: true,
        recipientIds: ['recipient-primary'],
        channels: ['email'],
      },
      atRiskTenant: {
        enabled: true,
        recipientIds: ['recipient-ops', 'recipient-billing'],
        channels: ['email'],
      },
      complianceConsentExpired: {
        enabled: true,
        recipientIds: ['recipient-primary', 'recipient-ops'],
        channels: ['email', 'sms'],
      },
    },
  },
  planName: 'Pro',
  planStatus: 'active',
  actualPriceMonthly: 597,
  currentPeriodStart: '2025-11-01',
  currentPeriodEnd: '2025-11-30',
  callsThisMonth: 842,
  bookingsThisMonth: 96,
  totalCallsLimit: 2000,
  modules: {
    intake: true,
    draft: false,
    settle: false,
    connect: false,
  },
}

type SettingsTabId =
  | 'profile'
  | 'integrations'
  | 'compliance'
  | 'voice_ai'
  | 'notifications'
  | 'billing'
  | 'security'

type CalendarConnectionsTabId =
  | 'connections'
  | 'attorney_assignments'
  | 'tool_configuration'
  | 'sync_settings'
  | 'user_access'

const TABS: { id: SettingsTabId; label: string }[] = [
  { id: 'profile', label: 'Profile' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'compliance', label: 'Compliance' },
  { id: 'voice_ai', label: 'Voice & AI' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'billing', label: 'Billing & Plan' },
  { id: 'security', label: 'Security' },
]

const CALENDAR_CONNECTIONS_TABS: { id: CalendarConnectionsTabId; label: string }[] = [
  { id: 'connections', label: 'Calendar Connections' },
  { id: 'attorney_assignments', label: 'Attorney Assignments' },
  { id: 'tool_configuration', label: 'Tool Configuration' },
  { id: 'sync_settings', label: 'Sync Settings' },
  { id: 'user_access', label: 'User Access' },
]

// Mock data for Calendar Connections suite
interface CalendarConnection {
  id: string
  provider: 'google' | 'office365' | 'calcom'
  providerName: string
  providerIcon: string
  status: 'connected' | 'disconnected' | 'error'
  accountEmail: string
  lastSyncedAt: string | null
  calendars: {
    id: string
    name: string
    selected: boolean
  }[]
}

interface AttorneyAssignment {
  id: string
  name: string
  role: string
  email: string
  calendarCount: number
  calendars: {
    id: string
    provider: 'google' | 'office365' | 'calcom'
    calendarName: string
    isPrimary: boolean
  }[]
}

interface CalendarTool {
  id: string
  name: string
  description: string
  icon: string
  integrationProvider: 'google' | 'office365' | 'calcom' | 'none'
  details: string
}

interface SyncSettings {
  syncFrequencyMinutes: number
  conflictResolution: 'newest_wins' | 'manual' | 'tenant_wins'
  twoWaySync: boolean
  syncEventDetails: boolean
  syncReminders: boolean
  syncMeetingLinks: boolean
  syncParticipantInfo: boolean
  syncAttachments: boolean
  syncPrivateNotes: boolean
}

interface UserPermission {
  userId: string
  userName: string
  role: string
  view: boolean
  addEdit: boolean
  delete: boolean
  manageConnections: boolean
}

const MOCK_CALENDAR_CONNECTIONS: CalendarConnection[] = [
  {
    id: 'google-1',
    provider: 'google',
    providerName: 'Google Calendar',
    providerIcon: '📅',
    status: 'connected',
    accountEmail: 'calendar@oakwoodinjury.com',
    lastSyncedAt: '2025-01-15T10:30:00Z',
    calendars: [
      { id: 'cal-1', name: 'Primary Calendar', selected: true },
      { id: 'cal-2', name: 'Oakwood Injury Law', selected: true },
      { id: 'cal-3', name: 'Personal', selected: false },
    ],
  },
  {
    id: 'office365-1',
    provider: 'office365',
    providerName: 'Office 365',
    providerIcon: '📆',
    status: 'disconnected',
    accountEmail: '',
    lastSyncedAt: null,
    calendars: [],
  },
  {
    id: 'calcom-1',
    provider: 'calcom',
    providerName: 'Cal.com',
    providerIcon: '🗓️',
    status: 'disconnected',
    accountEmail: '',
    lastSyncedAt: null,
    calendars: [],
  },
]

const MOCK_ATTORNEY_ASSIGNMENTS: AttorneyAssignment[] = [
  {
    id: 'attorney-1',
    name: 'Sarah Chen',
    role: 'Managing Partner',
    email: 'sarah@oakwoodinjury.com',
    calendarCount: 2,
    calendars: [
      {
        id: 'cal-1',
        provider: 'google',
        calendarName: 'Primary Calendar',
        isPrimary: true,
      },
      {
        id: 'cal-2',
        provider: 'google',
        calendarName: 'Oakwood Injury Law',
        isPrimary: false,
      },
    ],
  },
  {
    id: 'attorney-2',
    name: 'Michael Rodriguez',
    role: 'Senior Attorney',
    email: 'michael@oakwoodinjury.com',
    calendarCount: 1,
    calendars: [
      {
        id: 'cal-3',
        provider: 'google',
        calendarName: 'Primary Calendar',
        isPrimary: true,
      },
    ],
  },
]

const MOCK_CALENDAR_TOOLS: CalendarTool[] = [
  {
    id: 'check-availability',
    name: 'Check Availability',
    description: 'Query attorney calendar availability for booking windows',
    icon: '🔍',
    integrationProvider: 'google',
    details: 'Uses Google Calendar API to check free/busy status',
  },
  {
    id: 'book-appointment',
    name: 'Book Appointment',
    description: 'Create calendar events for confirmed bookings',
    icon: '📝',
    integrationProvider: 'google',
    details: 'Creates events with client details and meeting links',
  },
  {
    id: 'cancel-appointment',
    name: 'Cancel Appointment',
    description: 'Remove or update calendar events when bookings are cancelled',
    icon: '❌',
    integrationProvider: 'google',
    details: 'Updates event status or deletes events',
  },
  {
    id: 'sync-calendars',
    name: 'Sync Calendars',
    description: 'Two-way sync between TrueVow and external calendars',
    icon: '🔄',
    integrationProvider: 'google',
    details: 'Bidirectional sync with conflict resolution',
  },
]

const MOCK_SYNC_SETTINGS: SyncSettings = {
  syncFrequencyMinutes: 5,
  conflictResolution: 'newest_wins',
  twoWaySync: true,
  syncEventDetails: true,
  syncReminders: true,
  syncMeetingLinks: true,
  syncParticipantInfo: true,
  syncAttachments: false,
  syncPrivateNotes: false,
}

const MOCK_USER_PERMISSIONS: UserPermission[] = [
  {
    userId: 'user-1',
    userName: 'Sarah Chen',
    role: 'Managing Partner',
    view: true,
    addEdit: true,
    delete: true,
    manageConnections: true,
  },
  {
    userId: 'user-2',
    userName: 'Michael Rodriguez',
    role: 'Senior Attorney',
    view: true,
    addEdit: true,
    delete: false,
    manageConnections: false,
  },
  {
    userId: 'user-3',
    userName: 'Emily Watson',
    role: 'Paralegal',
    view: true,
    addEdit: false,
    delete: false,
    manageConnections: false,
  },
]

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

export default function SettingsPage() {
  // TODO: Get tenant_id from context/auth (for now, use a placeholder)
  const [tenantId] = useState<string>('current-tenant-id') // Replace with actual tenant ID from auth
  const [activeTab, setActiveTab] = useState<SettingsTabId>('profile')
  const [calendarConnectionsTab, setCalendarConnectionsTab] = useState<CalendarConnectionsTabId>('connections')
  const [showRuleConfig, setShowRuleConfig] = useState<null | 'qualifiedLead' | 'errorRateAlert' | 'droppedCall' | 'bookingCreated' | 'atRiskTenant' | 'complianceConsentExpired'>(null)
  const [settings, setSettings] = useState<TenantSettings>(TENANT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Fetch settings from API
  useEffect(() => {
    async function fetchSettings() {
      try {
        setLoading(true)
        const response = await fetch(`/api/v1/tenants/${tenantId}/settings`)
        if (!response.ok) throw new Error('Failed to fetch settings')
        const data = await response.json()
        setSettings(data)
      } catch (error: any) {
        console.error('Error fetching settings:', error)
        // Fallback to mock data if API fails
        setSettings(TENANT_SETTINGS)
      } finally {
        setLoading(false)
      }
    }

    if (tenantId && tenantId !== 'current-tenant-id') {
      fetchSettings()
    } else {
      setLoading(false)
    }
  }, [tenantId])

  // Save settings handler
  async function handleSaveSettings(tab: SettingsTabId) {
    try {
      setSaving(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tab, ...settings }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save settings')
      }

      // Show success message (you can add a toast notification here)
      console.log('Settings saved successfully')
    } catch (error: any) {
      console.error('Error saving settings:', error)
      // Show error message (you can add a toast notification here)
    } finally {
      setSaving(false)
    }
  }

  const callsUsagePct = Math.min(
    100,
    Math.round((settings.callsThisMonth / (settings.totalCallsLimit || 1)) * 100),
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Settings</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Configure your firm&apos;s intake experience, compliance, integrations, and billing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button 
            onClick={() => window.location.reload()}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Cancel
          </button>
          <button 
            onClick={() => handleSaveSettings(activeTab)}
            disabled={saving || loading}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 font-medium text-tv-text-primary shadow-md disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-pill border px-3 py-1.5 font-medium transition-colors ${
                isActive
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {activeTab === 'profile' && (
            <section className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <h2 className="text-lg font-semibold text-tv-text-primary">Profile</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Basic firm information used across intake scripts, notifications, and billing.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Firm name</label>
                  <input
                    type="text"
                    value={settings.firmName}
                    onChange={(e) => setSettings(prev => ({ ...prev, firmName: e.target.value }))}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Bar number</label>
                  <input
                    type="text"
                    value={settings.barNumber}
                    onChange={(e) => setSettings(prev => ({ ...prev, barNumber: e.target.value }))}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Office address</label>
                  <textarea
                    rows={2}
                    value={settings.address}
                    onChange={(e) => setSettings(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Timezone</label>
                  <select
                    value={settings.timezone}
                    onChange={(e) => setSettings(prev => ({ ...prev, timezone: e.target.value }))}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="America/Los_Angeles">Pacific (PT)</option>
                    <option value="America/Denver">Mountain (MT)</option>
                    <option value="America/Chicago">Central (CT)</option>
                    <option value="America/New_York">Eastern (ET)</option>
                  </select>
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Default language</label>
                  <select
                    value={settings.defaultLanguage}
                    onChange={(e) => setSettings(prev => ({ ...prev, defaultLanguage: e.target.value as 'en' | 'es' }))}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="en">English (Benjamin)</option>
                    <option value="es">Spanish (Carmelo)</option>
                  </select>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-tv-text-primary">Practice areas</span>
                  <span className="text-[11px] text-tv-text-secondary">Used for routing & copy</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Personal injury', 'Motor vehicle accidents', 'Workers’ compensation'].map(
                    (area) => {
                      const selected = settings.practiceAreas.includes(area)
                      return (
                        <button
                          key={area}
                          type="button"
                          className={`rounded-pill border px-3 py-1 text-[11px] ${
                            selected
                              ? 'border-tv-accent-primary bg-tv-accent-primary/10 text-tv-accent-primary'
                              : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                          }`}
                        >
                          {area}
                        </button>
                      )
                    },
                  )}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'integrations' && (
            <div className="space-y-6">
              {/* Twilio & Clio Sections (Top) */}
              <section className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
                <h2 className="text-lg font-semibold text-tv-text-primary">Phone & CRM Integrations</h2>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Connect phone, calendar, and CRM systems used by your firm.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1 text-xs md:col-span-2">
                    <h3 className="text-sm font-semibold text-tv-text-primary">Twilio</h3>
                    <p className="text-[11px] text-tv-text-secondary">
                      Used for phone numbers, call routing, and SMS notifications.
                    </p>
                  </div>
                  <div className="space-y-1 text-xs">
                    <label className="font-medium text-tv-text-primary">Account SID</label>
                    <input
                      type="text"
                      value={settings.twilioSid}
                      onChange={(e) => setSettings(prev => ({ ...prev, twilioSid: e.target.value }))}
                      className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1 text-xs">
                    <label className="font-medium text-tv-text-primary">Auth token</label>
                    <input
                      type="password"
                      value={settings.twilioAuthToken}
                      onChange={(e) => setSettings(prev => ({ ...prev, twilioAuthToken: e.target.value }))}
                      className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1 text-xs">
                    <label className="font-medium text-tv-text-primary">Primary phone number</label>
                    <input
                      type="tel"
                      value={settings.primaryPhoneNumber}
                      onChange={(e) => setSettings(prev => ({ ...prev, primaryPhoneNumber: e.target.value }))}
                      className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-tv-text-primary">Clio</h3>
                        <p className="text-[11px] text-tv-text-secondary">
                          Sync qualified leads into Clio as matters.
                        </p>
                      </div>
                      <span className="rounded-pill bg-tv-bg-secondary px-2 py-[3px] text-[10px] text-tv-text-secondary">
                        {settings.clioApiKey ? 'Connected' : 'Not connected'}
                      </span>
                    </div>
                    <input
                      type="password"
                      placeholder="Paste Clio API key"
                      className="mt-2 w-full rounded-md border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-6 space-y-2 text-xs">
                  <h3 className="text-sm font-semibold text-tv-text-primary">Enabled channels</h3>
                  <div className="flex flex-wrap gap-2">
                    {['phone', 'web_chat', 'web_voice', 'sms'].map((channel) => {
                      const selected = settings.enabledChannels.includes(
                        channel as TenantSettings['enabledChannels'][number],
                      )
                      const label =
                        channel === 'phone'
                          ? 'Phone'
                          : channel === 'web_chat'
                          ? 'Web chat'
                          : channel === 'web_voice'
                          ? 'Web voice'
                          : 'SMS (coming soon)'
                      return (
                        <button
                          key={channel}
                          type="button"
                          disabled={channel === 'sms'}
                          className={`rounded-pill border px-3 py-1 text-[11px] ${
                            selected
                              ? 'border-tv-accent-secondary bg-tv-accent-secondary/10 text-tv-accent-secondary'
                              : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                          } ${channel === 'sms' ? 'opacity-50' : ''}`}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </section>

              {/* Calendar Connections Suite */}
              <section className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-tv-text-primary">Calendar Connections</h2>
                    <p className="mt-1 text-xs text-tv-text-secondary">
                      Manage your calendar connections for scheduling and availability.
                    </p>
                  </div>
                  <button className="inline-flex items-center rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
                    + Add Calendar
                  </button>
                </div>

                {/* Secondary Tabs */}
                <div className="mt-6 flex flex-wrap gap-2 border-b border-tv-border pb-2">
                  {CALENDAR_CONNECTIONS_TABS.map((tab) => {
                    const isActive = calendarConnectionsTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setCalendarConnectionsTab(tab.id)}
                        className={`inline-flex items-center gap-2 rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                          isActive
                            ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                            : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
                        }`}
                      >
                        <span>
                          {tab.id === 'connections' && '📅'}
                          {tab.id === 'attorney_assignments' && '👥'}
                          {tab.id === 'tool_configuration' && '🔧'}
                          {tab.id === 'sync_settings' && '⚙️'}
                          {tab.id === 'user_access' && '🔐'}
                        </span>
                        {tab.label}
                      </button>
                    )
                  })}
                </div>

                {/* Calendar Connections Tab */}
                {calendarConnectionsTab === 'connections' && (
                  <div className="mt-6">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {MOCK_CALENDAR_CONNECTIONS.map((connection) => {
                        const isConnected = connection.status === 'connected'
                        const statusColor =
                          connection.status === 'connected'
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : connection.status === 'error'
                            ? 'bg-tv-accent-danger/10 text-tv-accent-danger'
                            : 'bg-tv-bg-primary text-tv-text-secondary'

                        return (
                          <div
                            key={connection.id}
                            className="rounded-lg border border-tv-border bg-tv-bg-primary p-4 shadow-soft"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-3">
                                <div className="text-2xl">{connection.providerIcon}</div>
                                <div>
                                  <h3 className="text-sm font-semibold text-tv-text-primary">
                                    {connection.provider === 'google' && 'Work Gmail'}
                                    {connection.provider === 'office365' && 'Office 365'}
                                    {connection.provider === 'calcom' && 'Cal.com'}
                                  </h3>
                                  <p className="text-[11px] text-tv-text-secondary">
                                    {connection.providerName}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                              <span
                                className={`inline-flex rounded-pill px-2.5 py-[3px] text-[11px] font-semibold ${statusColor}`}
                              >
                                {isConnected ? 'Connected' : connection.status === 'error' ? 'Error' : 'Setup Required'}
                              </span>
                            </div>

                            {isConnected && connection.lastSyncedAt && (
                              <p className="mt-2 text-[11px] text-tv-text-secondary">
                                Last synced:{' '}
                                {new Date(connection.lastSyncedAt).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit',
                                })}
                              </p>
                            )}

                            {isConnected && connection.calendars.length > 0 && (
                              <div className="mt-3 space-y-1">
                                <p className="text-[11px] font-medium text-tv-text-secondary">
                                  Connected Calendars:
                                </p>
                                {connection.calendars.map((cal) => (
                                  <label
                                    key={cal.id}
                                    className="flex items-center gap-2 text-[11px] text-tv-text-secondary"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={cal.selected}
                                      className="h-3 w-3 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                    />
                                    <span
                                      className={`h-2 w-2 rounded-full ${
                                        cal.selected ? 'bg-tv-accent-primary' : 'bg-tv-border'
                                      }`}
                                    />
                                    <span>{cal.name}</span>
                                  </label>
                                ))}
                              </div>
                            )}

                            <div className="mt-4 flex gap-2">
                              {isConnected ? (
                                <>
                                  <button className="flex-1 rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                                    🔄 Sync
                                  </button>
                                  <button className="flex-1 rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                                    ⚙️ Settings
                                  </button>
                                </>
                              ) : (
                                <button className="w-full rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
                                  Connect Calendar
                                </button>
                              )}
                              {!isConnected && (
                                <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                                  🗑️ Remove
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Attorney Assignments Tab */}
                {calendarConnectionsTab === 'attorney_assignments' && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-tv-text-primary">
                        Attorney Calendar Assignments
                      </h3>
                      <button className="inline-flex items-center rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
                        + Assign Calendar
                      </button>
                    </div>

                    <div className="mt-4 space-y-4">
                      {MOCK_ATTORNEY_ASSIGNMENTS.map((attorney) => (
                        <div
                          key={attorney.id}
                          className="rounded-lg border border-tv-border bg-tv-bg-primary p-4 shadow-soft"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="text-sm font-semibold text-tv-text-primary">{attorney.name}</h4>
                              <p className="text-[11px] text-tv-text-secondary">
                                {attorney.role} • {attorney.email}
                              </p>
                            </div>
                            <span
                              className={`inline-flex rounded-pill px-2.5 py-[3px] text-[11px] font-semibold ${
                                attorney.calendarCount > 0
                                  ? 'bg-emerald-500/10 text-emerald-300'
                                  : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                              }`}
                            >
                              {attorney.calendarCount} {attorney.calendarCount === 1 ? 'Calendar' : 'Calendars'}
                            </span>
                          </div>

                          {attorney.calendars.length > 0 && (
                            <div className="mt-4 overflow-hidden rounded-lg border border-tv-border">
                              <table className="min-w-full text-[11px]">
                                <thead className="bg-tv-bg-secondary/60">
                                  <tr>
                                    <th className="px-3 py-2 text-left font-semibold text-tv-text-secondary">
                                      Calendar
                                    </th>
                                    <th className="px-3 py-2 text-left font-semibold text-tv-text-secondary">
                                      Provider
                                    </th>
                                    <th className="px-3 py-2 text-left font-semibold text-tv-text-secondary">
                                      Primary
                                    </th>
                                    <th className="px-3 py-2 text-right font-semibold text-tv-text-secondary">
                                      Actions
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {attorney.calendars.map((cal) => (
                                    <tr
                                      key={cal.id}
                                      className="border-t border-tv-border bg-tv-bg-primary hover:bg-tv-bg-secondary/60"
                                    >
                                      <td className="px-3 py-2 text-tv-text-primary">{cal.calendarName}</td>
                                      <td className="px-3 py-2 text-tv-text-secondary">
                                        {cal.provider === 'google' ? 'Google Calendar' : cal.provider}
                                      </td>
                                      <td className="px-3 py-2">
                                        {cal.isPrimary ? (
                                          <span className="inline-flex rounded-pill bg-emerald-500/10 px-2 py-[2px] text-[10px] font-medium text-emerald-300">
                                            Primary
                                          </span>
                                        ) : (
                                          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-2 py-[2px] text-[10px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                                            Set Primary
                                          </button>
                                        )}
                                      </td>
                                      <td className="px-3 py-2 text-right">
                                        <button className="text-tv-text-secondary hover:text-tv-accent-danger">
                                          🗑️
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tool Configuration Tab */}
                {calendarConnectionsTab === 'tool_configuration' && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-tv-text-primary">Calendar Tool Configuration</h3>
                      <div className="flex items-center gap-3">
                        <select className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none">
                          <option>All Providers</option>
                          <option>Google Calendar</option>
                          <option>Office 365</option>
                          <option>Cal.com</option>
                        </select>
                        <button className="inline-flex items-center rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                          + Create Custom Tool
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {MOCK_CALENDAR_TOOLS.map((tool) => (
                        <div
                          key={tool.id}
                          className="rounded-lg border border-tv-border bg-tv-bg-primary p-4 shadow-soft"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{tool.icon}</span>
                              <div>
                                <h4 className="text-sm font-semibold text-tv-text-primary">{tool.name}</h4>
                                <p className="mt-1 text-[11px] text-tv-text-secondary">{tool.description}</p>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3">
                            <span className="inline-flex rounded-pill bg-tv-accent-primary/10 px-2 py-[2px] text-[10px] font-medium text-tv-accent-primary">
                              {tool.integrationProvider === 'google'
                                ? 'Google Calendar'
                                : tool.integrationProvider === 'office365'
                                ? 'Office 365'
                                : tool.integrationProvider === 'calcom'
                                ? 'Cal.com'
                                : 'None'}
                            </span>
                          </div>

                          {tool.details && (
                            <p className="mt-2 text-[11px] text-tv-text-secondary">{tool.details}</p>
                          )}

                          <div className="mt-4 flex gap-2">
                            <button className="flex-1 rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                              🔄 Sync
                            </button>
                            <button className="flex-1 rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                              Configure Tool
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sync Settings Tab */}
                {calendarConnectionsTab === 'sync_settings' && (
                  <div className="mt-6">
                    <h3 className="text-sm font-semibold text-tv-text-primary">
                      Calendar Synchronization Settings
                    </h3>
                    <p className="mt-1 text-xs text-tv-text-secondary">
                      Configure global synchronization settings for calendar integration.
                    </p>

                    <div className="mt-6 space-y-6">
                      {/* Sync Frequency */}
                      <div className="space-y-2 text-xs">
                        <label className="font-medium text-tv-text-primary">Default Sync Interval</label>
                        <select
                          defaultValue={MOCK_SYNC_SETTINGS.syncFrequencyMinutes.toString()}
                          className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                        >
                          <option value="1">1 minute</option>
                          <option value="5">5 minutes</option>
                          <option value="15">15 minutes</option>
                          <option value="30">30 minutes</option>
                          <option value="60">1 hour</option>
                        </select>
                        <p className="text-[11px] text-tv-text-secondary">
                          How often calendars should synchronize by default.
                        </p>
                      </div>

                      <div className="space-y-2 text-xs">
                        <label className="font-medium text-tv-text-primary">
                          Real-time Sync for Upcoming Events
                        </label>
                        <select
                          defaultValue="24"
                          className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                        >
                          <option value="1">Events within 1 hour</option>
                          <option value="6">Events within 6 hours</option>
                          <option value="24">Events within 24 hours</option>
                          <option value="48">Events within 48 hours</option>
                        </select>
                        <p className="text-[11px] text-tv-text-secondary">
                          Provides more frequent sync for imminent appointments.
                        </p>
                      </div>

                      {/* Conflict Resolution */}
                      <div className="space-y-2 text-xs">
                        <label className="font-medium text-tv-text-primary">Default Resolution Strategy</label>
                        <select
                          defaultValue={MOCK_SYNC_SETTINGS.conflictResolution}
                          className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                        >
                          <option value="newest_wins">Newest Modification Wins</option>
                          <option value="tenant_wins">Tenant App Wins</option>
                          <option value="manual">Manual Resolution Required</option>
                        </select>
                        <p className="text-[11px] text-tv-text-secondary">
                          How to resolve conflicts between calendar sources.
                        </p>
                      </div>

                      <div className="space-y-2 text-xs">
                        <label className="font-medium text-tv-text-primary">Auto-Resolve Threshold</label>
                        <select
                          defaultValue="minor"
                          className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                        >
                          <option value="minor">Minor Changes Only</option>
                          <option value="all">All Changes</option>
                          <option value="none">Never Auto-Resolve</option>
                        </select>
                        <p className="text-[11px] text-tv-text-secondary">
                          When to automatically apply the resolution strategy.
                        </p>
                      </div>

                      {/* Sync Direction & Data */}
                      <div className="space-y-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-xs">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={MOCK_SYNC_SETTINGS.twoWaySync}
                            className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                          />
                          <span className="font-medium text-tv-text-primary">Enable Two-way Synchronization</span>
                        </label>
                        <p className="text-[11px] text-tv-text-secondary">
                          Changes can flow both to and from external calendars.
                        </p>

                        <div className="mt-3 space-y-2">
                          <p className="font-medium text-tv-text-primary">Data to Synchronize:</p>
                          {[
                            { key: 'syncEventDetails', label: 'Event Details', checked: MOCK_SYNC_SETTINGS.syncEventDetails },
                            { key: 'syncReminders', label: 'Reminders', checked: MOCK_SYNC_SETTINGS.syncReminders },
                            { key: 'syncMeetingLinks', label: 'Meeting Links', checked: MOCK_SYNC_SETTINGS.syncMeetingLinks },
                            { key: 'syncParticipantInfo', label: 'Participant Information', checked: MOCK_SYNC_SETTINGS.syncParticipantInfo },
                            { key: 'syncAttachments', label: 'Attachments', checked: MOCK_SYNC_SETTINGS.syncAttachments },
                            { key: 'syncPrivateNotes', label: 'Private Notes', checked: MOCK_SYNC_SETTINGS.syncPrivateNotes },
                          ].map((item) => (
                            <label key={item.key} className="flex items-center gap-2 text-[11px] text-tv-text-secondary">
                              <input
                                type="checkbox"
                                checked={item.checked}
                                className="h-3 w-3 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                              />
                              <span>{item.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-2">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        Reset to Defaults
                      </button>
                      <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
                        Save Sync Settings
                      </button>
                    </div>
                  </div>
                )}

                {/* User Access Tab */}
                {calendarConnectionsTab === 'user_access' && (
                  <div className="mt-6">
                    <h3 className="text-sm font-semibold text-tv-text-primary">Calendar Permissions</h3>
                    <p className="mt-1 text-xs text-tv-text-secondary">
                      Manage which users and roles can access calendar features.
                    </p>

                    {/* User Permissions Table */}
                    <div className="mt-6">
                      <h4 className="mb-3 text-xs font-semibold text-tv-text-primary">User Permissions</h4>
                      <div className="overflow-hidden rounded-lg border border-tv-border">
                        <table className="min-w-full text-[11px]">
                          <thead className="bg-tv-bg-secondary/60">
                            <tr>
                              <th className="px-3 py-2 text-left font-semibold text-tv-text-secondary">USER</th>
                              <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">VIEW</th>
                              <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">
                                ADD/EDIT
                              </th>
                              <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">DELETE</th>
                              <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">
                                MANAGE CONNECTIONS
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {MOCK_USER_PERMISSIONS.map((user) => (
                              <tr
                                key={user.userId}
                                className="border-t border-tv-border bg-tv-bg-primary hover:bg-tv-bg-secondary/60"
                              >
                                <td className="px-3 py-2">
                                  <div className="text-tv-text-primary">{user.userName}</div>
                                  <div className="text-[10px] text-tv-text-secondary">{user.role}</div>
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={user.view}
                                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                  />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={user.addEdit}
                                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                  />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={user.delete}
                                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                  />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={user.manageConnections}
                                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Role Defaults Table */}
                    <div className="mt-6">
                      <h4 className="mb-3 text-xs font-semibold text-tv-text-primary">Role Defaults</h4>
                      <div className="overflow-hidden rounded-lg border border-tv-border">
                        <table className="min-w-full text-[11px]">
                          <thead className="bg-tv-bg-secondary/60">
                            <tr>
                              <th className="px-3 py-2 text-left font-semibold text-tv-text-secondary">ROLE</th>
                              <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">VIEW</th>
                              <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">
                                ADD/EDIT
                              </th>
                              <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">DELETE</th>
                              <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">
                                MANAGE CONNECTIONS
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {[
                              { role: 'Administrator', view: true, addEdit: true, delete: true, manageConnections: true },
                              { role: 'Attorney', view: true, addEdit: true, delete: false, manageConnections: false },
                              { role: 'Paralegal', view: true, addEdit: false, delete: false, manageConnections: false },
                            ].map((rolePerm, idx) => (
                              <tr
                                key={idx}
                                className="border-t border-tv-border bg-tv-bg-primary hover:bg-tv-bg-secondary/60"
                              >
                                <td className="px-3 py-2 text-tv-text-primary">{rolePerm.role}</td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={rolePerm.view}
                                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                  />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={rolePerm.addEdit}
                                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                  />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={rolePerm.delete}
                                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                  />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={rolePerm.manageConnections}
                                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'compliance' && (
            <section className="space-y-6 rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <h2 className="text-lg font-semibold text-tv-text-primary">Compliance</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Configure TCPA, HIPAA, and UPL settings for Bar-compliant intake.
              </p>

              {/* TCPA */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-tv-text-primary">TCPA consent</h3>
                  <span className="text-[11px] text-tv-text-secondary">Shown on calls & SMS</span>
                </div>
                <textarea
                  rows={3}
                  value={settings.tcpaConsentText}
                  onChange={(e) => setSettings(prev => ({ ...prev, tcpaConsentText: e.target.value }))}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>

              {/* HIPAA */}
              <div className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-xs">
                <div>
                  <h3 className="text-sm font-semibold text-tv-text-primary">HIPAA redaction</h3>
                  <p className="text-[11px] text-tv-text-secondary">
                    Automatically redacts medical details in logs and derived artifacts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSettings(prev => ({ ...prev, hipaaRedactionEnabled: !prev.hipaaRedactionEnabled }))}
                  className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                    settings.hipaaRedactionEnabled
                      ? 'bg-tv-accent-secondary'
                      : 'bg-tv-border'
                  }`}
                >
                  <div className={`h-4 w-4 rounded-full bg-tv-bg-primary transition-transform ${
                    settings.hipaaRedactionEnabled ? 'translate-x-4' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              {/* UPL */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-tv-text-primary">UPL disclaimer</h3>
                  <span className="text-[11px] text-tv-text-secondary">
                    Included in all non-attorney messaging.
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={settings.uplDisclaimerText}
                  onChange={(e) => setSettings(prev => ({ ...prev, uplDisclaimerText: e.target.value }))}
                  className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>

              {/* Engagement letter */}
              <div className="space-y-2 text-xs">
                <h3 className="text-sm font-semibold text-tv-text-primary">Engagement letter</h3>
                <p className="text-[11px] text-tv-text-secondary">
                  Optional. Used for post-intake follow-up and automation workflows.
                </p>
                <div className="flex flex-col gap-2 md:flex-row md:items-center">
                  <input
                    type="file"
                    accept="application/pdf"
                    className="text-[11px] text-tv-text-secondary file:mr-3 file:rounded-pill file:border-0 file:bg-tv-bg-secondary file:px-3 file:py-1.5 file:text-[11px] file:font-medium file:text-tv-text-secondary hover:file:bg-tv-bg-primary"
                  />
                  {settings.engagementLetterUrl && (
                    <button
                      type="button"
                      className="text-[11px] font-medium text-tv-accent-primary underline-offset-2 hover:underline"
                    >
                      View current PDF
                    </button>
                  )}
                </div>
              </div>

              {/* LLM toggle (disabled) */}
              <div className="space-y-2 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-tv-text-primary">
                      LLM-powered responses
                    </h3>
                    <p className="text-[11px] text-tv-text-secondary">
                      Disabled for Bar compliance. TrueVow Intake™ uses a deterministic FSM only.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled
                    className="flex h-5 w-9 cursor-not-allowed items-center rounded-full bg-tv-bg-secondary p-0.5"
                    title="LLM disabled for Bar compliance. TrueVow uses deterministic FSM only."
                  >
                    <div className="h-4 w-4 rounded-full bg-tv-border" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'voice_ai' && (
            <section className="space-y-6 rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <h2 className="text-lg font-semibold text-tv-text-primary">Voice &amp; AI</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Choose which voices are used and how sensitive the system is to background noise.
              </p>

              {/* Voice selection */}
              <div className="space-y-2 text-xs">
                <h3 className="text-sm font-semibold text-tv-text-primary">Voice</h3>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {[
                    {
                      id: 'benjamin',
                      label: 'Benjamin',
                      description: 'US English, calm and professional.',
                    },
                    {
                      id: 'carmelo',
                      label: 'Carmelo',
                      description: 'US Spanish, warm and conversational.',
                    },
                  ].map((voice) => {
                    const selected = settings.voicePreference === voice.id
                    return (
                      <button
                        key={voice.id}
                        type="button"
                        onClick={() => setSettings(prev => ({ ...prev, voicePreference: voice.id }))}
                        className={`flex flex-col items-start rounded-lg border px-3 py-3 text-left ${
                          selected
                            ? 'border-tv-accent-primary bg-tv-accent-primary/10'
                            : 'border-tv-border bg-tv-bg-primary hover:bg-tv-bg-secondary'
                        }`}
                      >
                        <span className="text-sm font-medium text-tv-text-primary">
                          {voice.label}
                        </span>
                        <span className="mt-1 text-[11px] text-tv-text-secondary">
                          {voice.description}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* VAD sensitivity */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-tv-text-primary">VAD sensitivity</h3>
                  <span className="text-[11px] text-tv-text-secondary">
                    Controls how aggressively background noise is filtered.
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-tv-text-secondary">Low</span>
                  <div className="relative h-1.5 flex-1 rounded-full bg-tv-bg-primary">
                    <div className="absolute inset-y-0 left-0 w-2/3 rounded-full bg-gradient-to-r from-tv-accent-secondary to-tv-accent-primary" />
                  </div>
                  <span className="text-[11px] text-tv-text-secondary">High</span>
                </div>
                <div className="mt-1 text-[11px] text-tv-text-secondary">
                  Current: <span className="font-medium">Medium</span>
                </div>
              </div>

              {/* AI safety */}
              <div className="space-y-2 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-xs">
                <h3 className="text-sm font-semibold text-tv-text-primary">
                  AI safety &amp; compliance
                </h3>
                <p className="text-[11px] text-tv-text-secondary">
                  TrueVow Intake™ uses a deterministic finite state machine (FSM) for all intake
                  decisions. No LLM is in the execution path. This ensures Bar compliance, zero
                  hallucinations, and full auditability.
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-tv-text-primary">
                      LLM-powered responses
                    </p>
                    <p className="text-[11px] text-tv-text-secondary">
                      Permanently disabled for legal intake workflows.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled
                    className="flex h-5 w-9 cursor-not-allowed items-center rounded-full bg-tv-bg-secondary p-0.5"
                    title="LLM disabled for Bar compliance. TrueVow uses deterministic FSM only."
                  >
                    <div className="h-4 w-4 rounded-full bg-tv-border" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'notifications' && (
            <section className="space-y-6 rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <h2 className="text-lg font-semibold text-tv-text-primary">Notifications</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Decide who is notified, on which channel, and under what conditions.
              </p>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Recipients & channels */}
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-tv-text-primary">
                        Recipients &amp; channels
                      </h3>
                      <p className="mt-1 text-[11px] text-tv-text-secondary">
                        Enable or disable email and SMS per person. Primary contact cannot be
                        removed.
                      </p>
                    </div>
                    <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                      + Add recipient
                    </button>
                  </div>

                  <div className="mt-2 overflow-hidden rounded-lg border border-tv-border bg-tv-bg-primary">
                    <table className="min-w-full text-[11px]">
                      <thead className="bg-tv-bg-secondary/60">
                        <tr>
                          <th className="px-3 py-2 text-left font-semibold text-tv-text-secondary">
                            Name
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-tv-text-secondary">
                            Role
                          </th>
                          <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">
                            Email
                          </th>
                          <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">
                            SMS
                          </th>
                          <th className="px-3 py-2 text-center font-semibold text-tv-text-secondary">
                            Web
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {notificationsState.recipients.map((recipient) => (
                          <tr
                            key={recipient.id}
                            className="border-t border-tv-border bg-tv-bg-primary hover:bg-tv-bg-secondary/60"
                          >
                            <td className="px-3 py-2 text-tv-text-primary">{recipient.name}</td>
                            <td className="px-3 py-2 text-tv-text-secondary">{recipient.role}</td>
                            <td className="px-3 py-2 text-center">
                              <span
                                className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[10px] ${
                                  recipient.emailEnabled
                                    ? 'border-tv-accent-primary bg-tv-accent-primary/10 text-tv-accent-primary'
                                    : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary'
                                }`}
                              >
                                E
                              </span>
                            </td>
                            <td className="px-3 py-2 text-center">
                              <span
                                className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[10px] ${
                                  recipient.smsEnabled
                                    ? 'border-tv-accent-secondary bg-tv-accent-secondary/10 text-tv-accent-secondary'
                                    : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary'
                                }`}
                              >
                                S
                              </span>
                            </td>
                            <td className="px-3 py-2 text-center">
                              <span
                                className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[10px] ${
                                  recipient.webEnabled
                                    ? 'border-tv-accent-primary bg-tv-accent-primary/10 text-tv-accent-primary'
                                    : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary'
                                }`}
                              >
                                W
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-[11px] text-tv-text-secondary">
                    SMS alerts require explicit TCPA consent (see the Compliance tab). Email and
                    web notifications are suitable for most operational alerts.
                  </p>
                </div>

                {/* Routing rules */}
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-tv-text-primary">
                        Routing rules
                      </h3>
                      <p className="mt-1 text-[11px] text-tv-text-secondary">
                        Define when notifications are sent, and who should receive them.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {/* Qualified lead */}
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-tv-text-primary">
                          Qualified lead created
                        </p>
                        <p className="mt-1 text-[11px] text-tv-text-secondary">
                          Notify your intake and ops team when a lead is marked qualified by the
                          FSM.
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button
                          type="button"
                          className={`flex h-5 w-9 items-center rounded-full p-0.5 ${
                            notificationsState.rules.qualifiedLead.enabled
                              ? 'bg-tv-accent-secondary'
                              : 'bg-tv-border'
                          }`}
                        >
                          <div className="h-4 w-4 rounded-full bg-tv-bg-primary" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRuleConfig('qualifiedLead')}
                          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                        >
                          Configure
                        </button>
                      </div>
                    </div>

                    {/* Error rate */}
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-tv-text-primary">
                          Intake error rate &gt; 5% in 10 minutes
                        </p>
                        <p className="mt-1 text-[11px] text-tv-text-secondary">
                          Alert ops when the intake pipeline is failing more often than expected.
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button
                          type="button"
                          className={`flex h-5 w-9 items-center rounded-full p-0.5 ${
                            notificationsState.rules.errorRateAlert.enabled
                              ? 'bg-tv-accent-secondary'
                              : 'bg-tv-border'
                          }`}
                        >
                          <div className="h-4 w-4 rounded-full bg-tv-bg-primary" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRuleConfig('errorRateAlert')}
                          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                        >
                          Configure
                        </button>
                      </div>
                    </div>

                    {/* Dropped call */}
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-tv-text-primary">
                          Call dropped pre-qualification
                        </p>
                        <p className="mt-1 text-[11px] text-tv-text-secondary">
                          Optional, high-volume alert for calls that end before a lead is qualified.
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button
                          type="button"
                          className={`flex h-5 w-9 items-center rounded-full p-0.5 ${
                            notificationsState.rules.droppedCall.enabled
                              ? 'bg-tv-accent-secondary'
                              : 'bg-tv-border'
                          }`}
                        >
                          <div className="h-4 w-4 rounded-full bg-tv-bg-primary" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRuleConfig('droppedCall')}
                          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                        >
                          Configure
                        </button>
                      </div>
                    </div>

                    {/* Booking created */}
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-tv-text-primary">
                          Booking created (client confirmed)
                        </p>
                        <p className="mt-1 text-[11px] text-tv-text-secondary">
                          Notify the primary contact or calendar owner when a booking is confirmed.
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button
                          type="button"
                          className={`flex h-5 w-9 items-center rounded-full p-0.5 ${
                            notificationsState.rules.bookingCreated.enabled
                              ? 'bg-tv-accent-secondary'
                              : 'bg-tv-border'
                          }`}
                        >
                          <div className="h-4 w-4 rounded-full bg-tv-bg-primary" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRuleConfig('bookingCreated')}
                          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                        >
                          Configure
                        </button>
                      </div>
                    </div>

                    {/* At-risk tenant */}
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-tv-text-primary">
                          Tenant marked at-risk
                        </p>
                        <p className="mt-1 text-[11px] text-tv-text-secondary">
                          Send a heads-up when usage drops or billing suggests churn risk.
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button
                          type="button"
                          className={`flex h-5 w-9 items-center rounded-full p-0.5 ${
                            notificationsState.rules.atRiskTenant.enabled
                              ? 'bg-tv-accent-secondary'
                              : 'bg-tv-border'
                          }`}
                        >
                          <div className="h-4 w-4 rounded-full bg-tv-bg-primary" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRuleConfig('atRiskTenant')}
                          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                        >
                          Configure
                        </button>
                      </div>
                    </div>

                    {/* Compliance consent expired (locked) */}
                    <div className="flex items-start justify-between gap-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-tv-text-primary">
                          Compliance consent expired
                        </p>
                        <p className="mt-1 text-[11px] text-tv-text-secondary">
                          Always alert when TCPA or other consent requirements are no longer
                          satisfied. This rule is required for compliance and cannot be disabled.
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button
                          type="button"
                          disabled
                          className="flex h-5 w-9 cursor-not-allowed items-center rounded-full bg-tv-accent-danger p-0.5 opacity-80"
                          title="Required for compliance – cannot be disabled."
                        >
                          <div className="h-4 w-4 rounded-full bg-tv-bg-primary" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRuleConfig('complianceConsentExpired')}
                          className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                        >
                          Configure
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-[11px] text-tv-text-secondary">
                    <p className="font-medium text-tv-text-primary">Routing safety</p>
                    <p className="mt-1">
                      All notifications are driven by deterministic FSM state and system events. No
                      generative AI or LLMs are used to create or route alerts. SMS notifications
                      must always include STOP instructions and documented TCPA consent.
                    </p>
                  </div>
                </div>
              </div>

              {/* Simple placeholder for rule configuration modal */}
              {showRuleConfig && (
                <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
                  <div className="w-full max-w-md rounded-lg border border-tv-border bg-tv-bg-secondary p-5 shadow-lg">
                    <h3 className="text-sm font-semibold text-tv-text-primary">
                      Configure rule
                    </h3>
                    <p className="mt-1 text-[11px] text-tv-text-secondary">
                      Choose recipients and channels for this rule. This is a visual placeholder; in
                      a future iteration it will connect to rule-specific settings and throttling
                      options.
                    </p>
                    <div className="mt-4 text-[11px] text-tv-text-secondary">
                      <p>Rule: {showRuleConfig}</p>
                      <p className="mt-2">
                        Condition builder (e.g., &quot;region = CA&quot;) will be added when we wire
                        this to the underlying notification_rules table.
                      </p>
                    </div>
                    <div className="mt-4 flex justify-end gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setShowRuleConfig(null)}
                        className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {activeTab === 'billing' && (
            <section className="space-y-6 rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <h2 className="text-lg font-semibold text-tv-text-primary">Billing &amp; plan</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Review your current plan, usage, and upcoming charges.
              </p>

              {/* Current plan */}
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-tv-border bg-gradient-to-r from-tv-accent-primary/10 via-tv-accent-primary/5 to-tv-bg-secondary px-4 py-4 text-xs md:flex-row md:items-center">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-tv-text-secondary">
                    Current plan
                  </p>
                  <p className="mt-1 text-sm font-semibold text-tv-text-primary">
                    {settings.planName} •{' '}
                    {formatCurrency(settings.actualPriceMonthly)}/month
                  </p>
                  <p className="mt-1 text-[11px] text-tv-text-secondary">
                    Billing period {settings.currentPeriodStart} →{' '}
                    {settings.currentPeriodEnd}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    View invoices
                  </button>
                  <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                    Update payment method
                  </button>
                  <button className="rounded-pill bg-tv-accent-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-primary shadow-soft">
                    Upgrade to Enterprise
                  </button>
                </div>
              </div>

              {/* Usage meter */}
              <div className="space-y-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-4 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-tv-text-primary">Usage this month</p>
                    <p className="text-[11px] text-tv-text-secondary">
                      Calls and bookings across all intake channels.
                    </p>
                  </div>
                  <span className="rounded-pill bg-tv-bg-secondary px-3 py-[3px] text-[10px] text-tv-text-secondary">
                    {settings.callsThisMonth} calls · {settings.bookingsThisMonth}{' '}
                    bookings
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-tv-text-secondary">
                    <span>Calls</span>
                    <span>
                      {settings.callsThisMonth} / {settings.totalCallsLimit} (
                      {callsUsagePct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-tv-bg-secondary">
                    <div
                      className={`h-1.5 rounded-full ${
                        callsUsagePct > 90
                          ? 'bg-tv-accent-danger'
                          : 'bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary'
                      }`}
                      style={{ width: `${callsUsagePct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-tv-text-secondary">
                    {callsUsagePct > 90
                      ? 'You are close to your monthly call limit. Consider upgrading your plan.'
                      : 'Usage is within your current plan limits.'}
                  </div>
                </div>
              </div>

              {/* Plan info */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-xs">
                  <p className="text-sm font-semibold text-tv-text-primary">Plan features</p>
                  <ul className="mt-1 space-y-1 text-[11px] text-tv-text-secondary">
                    <li>• Up to 2,000 intake calls per month</li>
                    <li>• Multi-channel: phone, web chat, web voice</li>
                    <li>• Priority support and onboarding</li>
                  </ul>
                </div>
                <div className="space-y-2 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-xs">
                  <p className="text-sm font-semibold text-tv-text-primary">Churn risk</p>
                  <p className="mt-1 text-[11px] text-tv-text-secondary">
                    Based on payment history and usage trends, this tenant is considered{' '}
                    <span className="rounded-pill bg-tv-accent-secondary/15 px-2 py-[2px] font-medium text-tv-accent-secondary">
                      low risk
                    </span>
                    .
                  </p>
                </div>
              </div>

              {/* Modules block */}
              <div className="space-y-3 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-4 text-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-tv-text-primary">Modules</p>
                  <span className="rounded-pill bg-tv-bg-secondary px-3 py-[3px] text-[10px] text-tv-text-secondary">
                    Intake live · Draft / Settle / Connect reserved
                  </span>
                </div>
                <p className="text-[11px] text-tv-text-secondary">
                  Control which product modules are available for this tenant. Future modules are
                  shown for planning and billing alignment but may not be enabled in the tenant app
                  yet.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {[
                    {
                      key: 'intake' as const,
                      label: 'Intake',
                      description: 'FSM-based intake across phone, web chat, and web voice.',
                    },
                    {
                      key: 'draft' as const,
                      label: 'Draft (coming soon)',
                      description: 'AI-assisted draft generation for intake outputs.',
                    },
                    {
                      key: 'settle' as const,
                      label: 'Settle (coming soon)',
                      description: 'Offer generation and negotiation support.',
                    },
                    {
                      key: 'connect' as const,
                      label: 'Connect (coming soon)',
                      description: 'Referral routing to partner firms and networks.',
                    },
                  ].map((module) => {
                    const enabled = settings.modules[module.key]
                    const isFuture =
                      module.key === 'draft' || module.key === 'settle' || module.key === 'connect'
                    return (
                      <div
                        key={module.key}
                        className={`flex flex-col justify-between rounded-lg border px-3 py-3 ${
                          enabled
                            ? 'border-tv-accent-primary bg-tv-accent-primary/10'
                            : 'border-tv-border bg-tv-bg-secondary'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-tv-text-primary">
                              {module.label}
                            </span>
                            <span
                              className={`rounded-pill px-2 py-[2px] text-[10px] ${
                                enabled
                                  ? 'bg-tv-accent-secondary/20 text-tv-accent-secondary'
                                  : 'bg-tv-bg-primary text-tv-text-secondary'
                              }`}
                            >
                              {enabled ? 'Included' : isFuture ? 'Reserved' : 'Not included'}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-tv-text-secondary">
                            {module.description}
                          </p>
                        </div>
                        {isFuture && (
                          <p className="mt-2 text-[10px] text-tv-text-secondary">
                            Planned for Phase 2+/3. Enabling will require module-specific
                            configuration and billing changes.
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'security' && (
            <section className="space-y-6 rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
              <h2 className="text-lg font-semibold text-tv-text-primary">Security</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Manage API keys, authentication, and security settings for your firm.
              </p>

              {/* API Keys */}
              <div className="space-y-4 rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-tv-text-primary">API Keys</h3>
                    <p className="mt-1 text-[11px] text-tv-text-secondary">
                      Manage API keys for Tenant App integration and third-party services.
                    </p>
                  </div>
                  <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
                    + Generate API Key
                  </button>
                </div>
                <div className="space-y-2 text-xs">
                  <p className="text-[11px] text-tv-text-secondary">
                    API keys are used by Tenant App to authenticate with SaaS Admin. Rotate keys regularly for security.
                  </p>
                  <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-3">
                    <p className="text-[11px] text-tv-text-secondary">No API keys configured yet.</p>
                  </div>
                </div>
              </div>

              {/* Two-Factor Authentication */}
              <div className="space-y-4 rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-tv-text-primary">Two-Factor Authentication</h3>
                    <p className="mt-1 text-[11px] text-tv-text-secondary">
                      Require 2FA for all admin users accessing this tenant.
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                      false ? 'bg-tv-accent-secondary' : 'bg-tv-border'
                    }`}
                  >
                    <div className={`h-4 w-4 rounded-full bg-tv-bg-primary transition-transform ${
                      false ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              </div>

              {/* IP Whitelist */}
              <div className="space-y-4 rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                <div>
                  <h3 className="text-sm font-semibold text-tv-text-primary">IP Whitelist</h3>
                  <p className="mt-1 text-[11px] text-tv-text-secondary">
                    Restrict API access to specific IP addresses (optional).
                  </p>
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="192.168.1.1, 10.0.0.0/8"
                    className="w-full rounded-md border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                  <p className="text-[11px] text-tv-text-secondary">
                    Enter IP addresses or CIDR ranges, separated by commas.
                  </p>
                </div>
              </div>

              {/* Session Management */}
              <div className="space-y-4 rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                <div>
                  <h3 className="text-sm font-semibold text-tv-text-primary">Session Management</h3>
                  <p className="mt-1 text-[11px] text-tv-text-secondary">
                    Configure session timeout and security policies.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1 text-xs">
                    <label className="font-medium text-tv-text-primary">Session Timeout (minutes)</label>
                    <input
                      type="number"
                      defaultValue={30}
                      className="w-full rounded-md border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1 text-xs">
                    <label className="font-medium text-tv-text-primary">Max Concurrent Sessions</label>
                    <input
                      type="number"
                      defaultValue={5}
                      className="w-full rounded-md border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Audit Log */}
              <div className="space-y-4 rounded-lg border border-tv-border bg-tv-bg-primary p-4">
                <div>
                  <h3 className="text-sm font-semibold text-tv-text-primary">Audit Log</h3>
                  <p className="mt-1 text-[11px] text-tv-text-secondary">
                    View security events and access logs for this tenant.
                  </p>
                </div>
                <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
                  View Audit Log
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right-hand column: contextual help or future content; left as empty for now */}
        <div className="space-y-6">
          <section className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">How settings apply</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Changes here update how TrueVow Intake™ behaves for this firm across all channels.
              Profile and compliance settings feed directly into the FSM configuration, while
              integrations and notifications control how the system connects to your tools.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
