'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/link'

interface CalendarConnection {
  connection_id: string
  tenant_id: string
  provider: 'google_calendar' | 'office365' | 'outlook' | 'apple_icloud' | 'other'
  account_email: string
  account_name?: string
  sync_enabled: boolean
  sync_direction: 'bidirectional' | 'one_way_inbound' | 'one_way_outbound'
  last_sync_at?: string
  sync_status: 'active' | 'error' | 'paused'
  error_message?: string
  calendar_id?: string
  calendar_name?: string
  oauth_token_encrypted?: string
  refresh_token_encrypted?: string
  expires_at?: string
}

interface CalendarAssignment {
  assignment_id: string
  connection_id: string
  tenant_user_id: string
  calendar_id?: string
  calendar_name?: string
  is_primary: boolean
}

export default function CalendarConnectionsPage() {
  const searchParams = useSearchParams()
  const tenantId = searchParams.get('tenant_id')
  const [connections, setConnections] = useState<CalendarConnection[]>([])
  const [assignments, setAssignments] = useState<CalendarAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditConnectionModal, setShowEditConnectionModal] = useState(false)
  const [showEditAssignmentModal, setShowEditAssignmentModal] = useState(false)
  const [selectedConnection, setSelectedConnection] = useState<CalendarConnection | null>(null)
  const [selectedAssignment, setSelectedAssignment] = useState<CalendarAssignment | null>(null)

  useEffect(() => {
    if (tenantId) {
      fetchConnections()
      fetchAssignments()
    } else {
      setLoading(false)
    }
  }, [tenantId])

  async function fetchConnections() {
    if (!tenantId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/calendar/connections`)
      if (!response.ok) throw new Error('Failed to fetch connections')
      const data = await response.json()
      setConnections(data.connections || [])
    } catch (error: any) {
      console.error('Error fetching calendar connections:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchAssignments() {
    if (!tenantId) return

    try {
      const response = await fetch(`/api/v1/tenants/${tenantId}/calendar/assignments`)
      if (!response.ok) throw new Error('Failed to fetch assignments')
      const data = await response.json()
      setAssignments(data.assignments || [])
    } catch (error: any) {
      console.error('Error fetching calendar assignments:', error)
    }
  }

  async function handleToggleSync(connectionId: string, enabled: boolean) {
    if (!tenantId) return

    try {
      const response = await fetch(`/api/v1/tenants/${tenantId}/calendar/connections/${connectionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sync_enabled: enabled }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update sync status')
      }

      fetchConnections()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  async function handleDisconnect(connectionId: string) {
    if (!tenantId) return
    if (!confirm('Are you sure you want to disconnect this calendar? This will stop all syncing.')) return

    try {
      const response = await fetch(`/api/v1/tenants/${tenantId}/calendar/connections/${connectionId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to disconnect calendar')
      }

      fetchConnections()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Loading calendar connections...</p>
      </div>
    )
  }

  if (!tenantId) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <p className="text-sm text-tv-text-secondary">Please select a tenant to manage calendar connections</p>
        <a href="/tenants" className="mt-4 text-sm text-tv-accent-primary hover:underline">
          Go to Tenants →
        </a>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-tv-text-primary">Calendar Connections Governance</h1>
        <p className="mt-1 text-sm text-tv-text-secondary">
          Manage calendar provider connections (Google Calendar, Office365, etc.) and assign calendars to staff members.
        </p>
      </div>

      {/* Calendar Connections */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-tv-text-primary">Calendar Provider Connections</h2>
          <button
            onClick={() => setShowAddModal(true)}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Add Connection
          </button>
        </div>

        {connections.length === 0 ? (
          <div className="rounded-lg border border-dashed border-tv-border p-8 text-center">
            <p className="text-sm text-tv-text-secondary">No calendar connections configured</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="mt-4 rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
            >
              Connect Calendar
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {connections.map((connection) => (
              <div
                key={connection.connection_id}
                className="rounded-lg border border-tv-border bg-tv-bg-primary p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-tv-bg-secondary">
                        {connection.provider === 'google_calendar' && '📅'}
                        {connection.provider === 'office365' && '📆'}
                        {connection.provider === 'outlook' && '📧'}
                        {connection.provider === 'apple_icloud' && '🍎'}
                        {connection.provider === 'other' && '📋'}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-tv-text-primary capitalize">
                          {connection.provider.replace('_', ' ')}
                        </h3>
                        <p className="text-xs text-tv-text-secondary">{connection.account_email}</p>
                        {connection.account_name && (
                          <p className="text-xs text-tv-text-secondary">{connection.account_name}</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 text-xs">
                      <div>
                        <span className="text-tv-text-secondary">Sync Direction: </span>
                        <span className="font-medium text-tv-text-primary capitalize">
                          {connection.sync_direction.replace('_', ' ')}
                        </span>
                      </div>
                      <div>
                        <span className="text-tv-text-secondary">Status: </span>
                        <span
                          className={`font-medium ${
                            connection.sync_status === 'active'
                              ? 'text-emerald-300'
                              : connection.sync_status === 'error'
                              ? 'text-tv-accent-danger'
                              : 'text-tv-text-secondary'
                          }`}
                        >
                          {connection.sync_status.toUpperCase()}
                        </span>
                      </div>
                      {connection.last_sync_at && (
                        <div>
                          <span className="text-tv-text-secondary">Last Sync: </span>
                          <span className="font-medium text-tv-text-primary">
                            {new Date(connection.last_sync_at).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      )}
                      {connection.calendar_name && (
                        <div>
                          <span className="text-tv-text-secondary">Calendar: </span>
                          <span className="font-medium text-tv-text-primary">{connection.calendar_name}</span>
                        </div>
                      )}
                    </div>
                    {connection.error_message && (
                      <div className="mt-2 rounded-md bg-tv-accent-danger/10 p-2">
                        <p className="text-xs text-tv-accent-danger">{connection.error_message}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleToggleSync(connection.connection_id, !connection.sync_enabled)}
                      className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
                        connection.sync_enabled
                          ? 'bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                          : 'bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
                      }`}
                    >
                      {connection.sync_enabled ? 'Sync Enabled' : 'Sync Disabled'}
                    </button>
                    <button
                      onClick={() => {
                        setSelectedConnection(connection)
                        setShowEditConnectionModal(true)
                      }}
                      className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDisconnect(connection.connection_id)}
                      className="rounded-pill border border-tv-accent-danger/20 bg-tv-accent-danger/10 px-3 py-1.5 text-xs font-medium text-tv-accent-danger hover:bg-tv-accent-danger/20"
                    >
                      Disconnect
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Calendar Assignments */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Calendar Assignments</h2>
        <p className="text-xs text-tv-text-secondary mb-4">
          Assign calendar connections to staff members. Each staff member can have multiple calendar assignments.
        </p>

        {assignments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-tv-border p-8 text-center">
            <p className="text-sm text-tv-text-secondary">No calendar assignments configured</p>
          </div>
        ) : (
          <div className="space-y-3">
            {assignments.map((assignment) => {
              const connection = connections.find((c) => c.connection_id === assignment.connection_id)
              return (
                <div
                  key={assignment.assignment_id}
                  className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-tv-bg-secondary">
                      <span className="text-xs">👤</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-tv-text-primary">
                        User ID: {assignment.tenant_user_id}
                      </p>
                      {connection && (
                        <p className="text-xs text-tv-text-secondary">
                          {connection.provider.replace('_', ' ')} - {connection.account_email}
                        </p>
                      )}
                      {assignment.calendar_name && (
                        <p className="text-xs text-tv-text-secondary">Calendar: {assignment.calendar_name}</p>
                      )}
                      {assignment.is_primary && (
                        <span className="mt-1 inline-block rounded-pill bg-tv-accent-primary/10 px-2 py-0.5 text-[10px] font-medium text-tv-accent-primary">
                          Primary
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedAssignment(assignment)
                      setShowEditAssignmentModal(true)
                    }}
                    className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                  >
                    Edit
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Add Connection Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Add Calendar Connection</h2>
            <p className="text-xs text-tv-text-secondary mb-4">
              Connect a calendar provider to enable appointment syncing.
            </p>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-tv-text-primary mb-2 block">Calendar Provider</label>
                <select className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none">
                  <option value="google_calendar">Google Calendar</option>
                  <option value="office365">Office 365</option>
                  <option value="outlook">Outlook</option>
                  <option value="apple_icloud">Apple iCloud</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="rounded-md border border-tv-border bg-tv-bg-primary p-4">
                <p className="text-xs text-tv-text-secondary">
                  <span className="font-medium">OAuth Setup Required:</span> Calendar connections require OAuth
                  authentication. Click the button below to initiate the OAuth flow.
                </p>
                <button className="mt-3 w-full rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
                  Connect with OAuth
                </button>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Connection Modal */}
      {showEditConnectionModal && selectedConnection && (
        <EditConnectionModal
          connection={selectedConnection}
          tenantId={tenantId || ''}
          onClose={() => {
            setShowEditConnectionModal(false)
            setSelectedConnection(null)
          }}
          onSave={() => {
            fetchConnections()
            setShowEditConnectionModal(false)
            setSelectedConnection(null)
          }}
        />
      )}

      {/* Edit Assignment Modal */}
      {showEditAssignmentModal && selectedAssignment && (
        <EditAssignmentModal
          assignment={selectedAssignment}
          tenantId={tenantId || ''}
          onClose={() => {
            setShowEditAssignmentModal(false)
            setSelectedAssignment(null)
          }}
          onSave={() => {
            fetchAssignments()
            setShowEditAssignmentModal(false)
            setSelectedAssignment(null)
          }}
        />
      )}
    </div>
  )
}

// Edit Connection Modal Component
function EditConnectionModal({
  connection,
  tenantId,
  onClose,
  onSave,
}: {
  connection: CalendarConnection
  tenantId: string
  onClose: () => void
  onSave: () => void
}) {
  const [accountName, setAccountName] = useState(connection.account_name || '')
  const [syncEnabled, setSyncEnabled] = useState(connection.sync_enabled)
  const [syncDirection, setSyncDirection] = useState(connection.sync_direction)
  const [calendarName, setCalendarName] = useState(connection.calendar_name || '')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    try {
      setSaving(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/calendar/connections/${connection.connection_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account_name: accountName,
          sync_enabled: syncEnabled,
          sync_direction: syncDirection,
          calendar_name: calendarName,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update connection')
      }

      onSave()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Edit Calendar Connection</h2>
          <button
            onClick={onClose}
            className="text-tv-text-secondary hover:text-tv-text-primary"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Account Email</label>
            <input
              type="email"
              value={connection.account_email}
              disabled
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary opacity-50"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Account Name</label>
            <input
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="Optional display name"
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Calendar Name</label>
            <input
              type="text"
              value={calendarName}
              onChange={(e) => setCalendarName(e.target.value)}
              placeholder="Calendar name"
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-2">
              <input
                type="checkbox"
                checked={syncEnabled}
                onChange={(e) => setSyncEnabled(e.target.checked)}
                className="rounded border-tv-border"
              />
              <span className="text-xs font-medium text-tv-text-secondary">Enable Sync</span>
            </label>
          </div>

          {syncEnabled && (
            <div>
              <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Sync Direction</label>
              <select
                value={syncDirection}
                onChange={(e) => setSyncDirection(e.target.value as any)}
                className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
              >
                <option value="bidirectional">Bidirectional</option>
                <option value="one_way_inbound">One Way (Inbound Only)</option>
                <option value="one_way_outbound">One Way (Outbound Only)</option>
              </select>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <button
              onClick={onClose}
              className="flex-1 rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Edit Assignment Modal Component
function EditAssignmentModal({
  assignment,
  tenantId,
  onClose,
  onSave,
}: {
  assignment: CalendarAssignment
  tenantId: string
  onClose: () => void
  onSave: () => void
}) {
  const [calendarName, setCalendarName] = useState(assignment.calendar_name || '')
  const [isPrimary, setIsPrimary] = useState(assignment.is_primary)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    try {
      setSaving(true)
      const response = await fetch(`/api/v1/tenants/${tenantId}/calendar/assignments/${assignment.assignment_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          calendar_name: calendarName,
          is_primary: isPrimary,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update assignment')
      }

      onSave()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Edit Calendar Assignment</h2>
          <button
            onClick={onClose}
            className="text-tv-text-secondary hover:text-tv-text-primary"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">User ID</label>
            <input
              type="text"
              value={assignment.tenant_user_id}
              disabled
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary opacity-50"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-tv-text-secondary">Calendar Name</label>
            <input
              type="text"
              value={calendarName}
              onChange={(e) => setCalendarName(e.target.value)}
              placeholder="Calendar name"
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="rounded border-tv-border"
              />
              <span className="text-xs font-medium text-tv-text-secondary">Primary Calendar</span>
            </label>
          </div>

          <div className="flex gap-2 pt-4">
            <button
              onClick={onClose}
              className="flex-1 rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

