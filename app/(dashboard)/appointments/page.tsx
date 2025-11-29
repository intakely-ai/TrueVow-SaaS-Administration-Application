'use client'

import { useState, useEffect } from 'react'

type ViewMode = 'day' | 'week' | 'month'
type AppointmentStatus = 'scheduled' | 'confirmed' | 'pending' | 'completed' | 'cancelled' | 'no_show'

interface Appointment {
  id: string
  title: string
  clientName: string
  clientEmail: string
  staffName: string
  staffEmail: string
  type: string
  date: string
  startTime: string
  endTime: string
  status: AppointmentStatus
  location: string
  notes: string
  attendees: string[]
  eventType: 'initial_consultation' | 'follow_up' | 'deposition' | 'court_hearing' | 'meeting' | 'other'
  meetingUrl?: string
  locationType?: string
}

interface StaffCalendar {
  id: string
  name: string
  role: string
  email: string
  color: string
  calendars?: any[]
}

const EVENT_TYPES = [
  { id: 'initial_consultation', label: 'Initial Consultation', color: '#8B5CF6' },
  { id: 'follow_up', label: 'Follow-up', color: '#3B82F6' },
  { id: 'deposition', label: 'Deposition', color: '#F59E0B' },
  { id: 'court_hearing', label: 'Court Hearing', color: '#EF4444' },
  { id: 'meeting', label: 'Meeting', color: '#10B981' },
  { id: 'other', label: 'Other', color: '#6B7280' },
]

export default function AppointmentsPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('week')
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedStaff, setSelectedStaff] = useState<string[]>([])
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [staffCalendars, setStaffCalendars] = useState<StaffCalendar[]>([])
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    title: '',
    clientName: '',
    clientEmail: '',
    attorneyId: '',
    eventType: 'other',
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    locationType: 'office',
    meetingUrl: '',
    notes: '',
  })
  const [tenantId, setTenantId] = useState<string | null>(null)

  useEffect(() => {
    // Fetch tenant ID from query params or API
    const urlParams = new URLSearchParams(window.location.search)
    const tenantParam = urlParams.get('tenant_id')
    
    if (tenantParam) {
      setTenantId(tenantParam)
    } else {
      // Try to get from localStorage (if set by tenant selector)
      const storedTenantId = localStorage.getItem('selectedTenantId')
      if (storedTenantId) {
        setTenantId(storedTenantId)
      } else {
        // Fetch default tenant from API
        fetchDefaultTenant()
      }
    }
  }, [])

  async function fetchDefaultTenant() {
    try {
      const response = await fetch('/api/v1/tenants?limit=1&status=active')
      if (response.ok) {
        const data = await response.json()
        if (data.data && data.data.length > 0) {
          setTenantId(data.data[0].tenant_id)
          localStorage.setItem('selectedTenantId', data.data[0].tenant_id)
        }
      }
    } catch (error) {
      console.error('Error fetching default tenant:', error)
    }
  }

  useEffect(() => {
    if (tenantId) {
      fetchAppointments()
      fetchStaff()
    }
  }, [tenantId, selectedDate, selectedStaff, selectedEventTypes])

  async function fetchAppointments() {
    if (!tenantId) return
    
    try {
      setLoading(true)
      const startDate = new Date(selectedDate)
      startDate.setDate(1) // First day of month
      const endDate = new Date(selectedDate)
      endDate.setMonth(endDate.getMonth() + 1)
      endDate.setDate(0) // Last day of month

      const params = new URLSearchParams({
        tenant_id: tenantId,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        ...(selectedStaff.length > 0 && { staff_id: selectedStaff[0] }),
      })

      const response = await fetch(`/api/v1/appointments?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch appointments')
      const data = await response.json()
      
      let filtered = data.appointments || []
      if (selectedEventTypes.length > 0) {
        filtered = filtered.filter((apt: Appointment) => selectedEventTypes.includes(apt.eventType))
      }
      
      setAppointments(filtered)
    } catch (error: any) {
      console.error('Error fetching appointments:', error)
      setAppointments([])
    } finally {
      setLoading(false)
    }
  }

  async function fetchStaff() {
    if (!tenantId) return
    
    try {
      const response = await fetch(`/api/v1/calendar/staff?tenant_id=${tenantId}`)
      if (!response.ok) throw new Error('Failed to fetch staff')
      const data = await response.json()
      setStaffCalendars(data.staff || [])
    } catch (error: any) {
      console.error('Error fetching staff:', error)
      setStaffCalendars([])
    }
  }

  async function handleSaveAppointment() {
    if (!tenantId) {
      alert('Error: Tenant ID not available. Please refresh the page.')
      return
    }
    
    try {
      const startDateTime = `${formData.date}T${formData.startTime}:00`
      const endDateTime = `${formData.date}T${formData.endTime}:00`

      const appointmentData = {
        tenant_id: tenantId,
        title: formData.title,
        client_name: formData.clientName,
        client_email: formData.clientEmail,
        attorney_id: formData.attorneyId || null,
        event_type: formData.eventType,
        start_time: startDateTime,
        end_time: endDateTime,
        location: formData.location,
        location_type: formData.locationType,
        meeting_url: formData.meetingUrl || null,
        notes: formData.notes || null,
      }

      const url = selectedAppointment 
        ? `/api/v1/appointments/${selectedAppointment.id}`
        : '/api/v1/appointments'
      
      const method = selectedAppointment ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appointmentData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to save appointment')
      }

      alert(selectedAppointment ? 'Appointment updated!' : 'Appointment created!')
      setShowAddModal(false)
      setSelectedAppointment(null)
      setFormData({
        title: '',
        clientName: '',
        clientEmail: '',
        attorneyId: '',
        eventType: 'other',
        date: '',
        startTime: '',
        endTime: '',
        location: '',
        locationType: 'office',
        meetingUrl: '',
        notes: '',
      })
      fetchAppointments()
    } catch (error: any) {
      alert(`Error: ${error.message}`)
    }
  }

  const filteredAppointments = appointments.filter((apt) => {
    if (selectedStaff.length > 0 && !selectedStaff.includes(apt.staffName)) return false
    if (selectedEventTypes.length > 0 && !selectedEventTypes.includes(apt.eventType)) return false
    return true
  })

  const scheduledCount = filteredAppointments.filter((a) => a.status === 'scheduled' || a.status === 'confirmed').length
  const pendingCount = filteredAppointments.filter((a) => a.status === 'pending').length
  const completedCount = filteredAppointments.filter((a) => a.status === 'completed').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Appointments & Schedule</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage appointments, view staff calendars, and track scheduled events.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + New Appointment
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-tv-text-secondary">Scheduled</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{scheduledCount}</p>
            </div>
            <div className="rounded-full bg-emerald-500/10 p-3">
              <span className="text-2xl">📅</span>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-tv-text-secondary">Pending</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{pendingCount}</p>
            </div>
            <div className="rounded-full bg-tv-accent-warning/10 p-3">
              <span className="text-2xl">⏳</span>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-tv-text-secondary">Completed</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{completedCount}</p>
            </div>
            <div className="rounded-full bg-tv-accent-primary/10 p-3">
              <span className="text-2xl">✅</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & View Controls */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('day')}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'day'
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
              }`}
            >
              Day
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'week'
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'month'
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
              }`}
            >
              Month
            </button>
          </div>

          {/* Staff Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-tv-text-secondary">Staff:</span>
            <div className="flex flex-wrap gap-2">
              {staffCalendars.map((staff) => {
                const isSelected = selectedStaff.includes(staff.name)
                return (
                  <button
                    key={staff.id}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedStaff(selectedStaff.filter((s) => s !== staff.name))
                      } else {
                        setSelectedStaff([...selectedStaff, staff.name])
                      }
                    }}
                    className={`rounded-pill border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      isSelected
                        ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                        : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                    }`}
                  >
                    {staff.name}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Event Type Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-tv-text-secondary">Event Type:</span>
            <div className="flex flex-wrap gap-2">
              {EVENT_TYPES.map((type) => {
                const isSelected = selectedEventTypes.includes(type.id)
                return (
                  <button
                    key={type.id}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedEventTypes(selectedEventTypes.filter((t) => t !== type.id))
                      } else {
                        setSelectedEventTypes([...selectedEventTypes, type.id])
                      }
                    }}
                    className={`rounded-pill border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      isSelected
                        ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                        : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                    }`}
                  >
                    {type.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Calendar View */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">
            {viewMode === 'day' && 'Day View'}
            {viewMode === 'week' && 'Week View'}
            {viewMode === 'month' && 'Month View'}
          </h2>
          <div className="flex items-center gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              ← Previous
            </button>
            <span className="text-xs font-medium text-tv-text-primary">
              {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Next →
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Today
            </button>
          </div>
        </div>

        {/* Appointments List (Simplified for now - can be enhanced with full calendar grid) */}
        <div className="space-y-3">
          {loading ? (
            <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-8 text-center">
              <p className="text-sm text-tv-text-secondary">Loading appointments...</p>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-8 text-center">
              <p className="text-sm text-tv-text-secondary">No appointments found for selected filters.</p>
            </div>
          ) : (
            filteredAppointments.map((appointment) => {
              const eventType = EVENT_TYPES.find((t) => t.id === appointment.eventType)
              const staff = staffCalendars.find((s) => s.name === appointment.staffName)
              const statusColor =
                appointment.status === 'confirmed' || appointment.status === 'scheduled'
                  ? 'bg-emerald-500/10 text-emerald-300'
                  : appointment.status === 'pending'
                  ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                  : appointment.status === 'completed'
                  ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                  : 'bg-tv-bg-primary text-tv-text-secondary'

              return (
                <div
                  key={appointment.id}
                  onClick={() => {
                    setSelectedAppointment(appointment)
                    setFormData({
                      title: appointment.title,
                      clientName: appointment.clientName,
                      clientEmail: appointment.clientEmail,
                      attorneyId: staff?.id || '',
                      eventType: appointment.eventType,
                      date: appointment.date,
                      startTime: appointment.startTime,
                      endTime: appointment.endTime,
                      location: appointment.location,
                      locationType: appointment.locationType || 'office',
                      meetingUrl: appointment.meetingUrl || '',
                      notes: appointment.notes,
                    })
                    setShowAddModal(true)
                  }}
                  className="cursor-pointer rounded-lg border border-tv-border bg-tv-bg-primary p-4 shadow-soft transition-all hover:border-tv-accent-primary hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: eventType?.color || '#6B7280' }}
                        />
                        <h3 className="text-sm font-semibold text-tv-text-primary">{appointment.title}</h3>
                        <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                          {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-4 text-[11px] text-tv-text-secondary">
                        <div>
                          <span className="font-medium">Client:</span> {appointment.clientName}
                        </div>
                        <div>
                          <span className="font-medium">Staff:</span> {appointment.staffName || 'Unassigned'}
                        </div>
                        <div>
                          <span className="font-medium">Date:</span> {appointment.date}
                        </div>
                        <div>
                          <span className="font-medium">Time:</span> {appointment.startTime} - {appointment.endTime}
                        </div>
                        <div>
                          <span className="font-medium">Location:</span> {appointment.location || '—'}
                        </div>
                        <div>
                          <span className="font-medium">Type:</span> {EVENT_TYPES.find(t => t.id === appointment.eventType)?.label || appointment.type}
                        </div>
                      </div>
                      {appointment.notes && (
                        <p className="mt-2 text-[11px] text-tv-text-secondary">{appointment.notes}</p>
                      )}
                      {appointment.meetingUrl && (
                        <a
                          href={appointment.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-block text-[11px] text-tv-accent-primary hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Join Meeting →
                        </a>
                      )}
                    </div>
                    <div className="ml-4 flex flex-col gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedAppointment(appointment)
                          setFormData({
                            title: appointment.title,
                            clientName: appointment.clientName,
                            clientEmail: appointment.clientEmail,
                            attorneyId: staff?.id || '',
                            eventType: appointment.eventType,
                            date: appointment.date,
                            startTime: appointment.startTime,
                            endTime: appointment.endTime,
                            location: appointment.location,
                            locationType: appointment.locationType || 'office',
                            meetingUrl: appointment.meetingUrl || '',
                            notes: appointment.notes,
                          })
                          setShowAddModal(true)
                        }}
                        className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Add/Edit Appointment Modal */}
      {(showAddModal || selectedAppointment) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-tv-text-primary">
                {selectedAppointment ? 'Edit Appointment' : 'Add New Appointment'}
              </h2>
              <button
                onClick={() => {
                  setShowAddModal(false)
                  setSelectedAppointment(null)
                }}
                className="text-tv-text-secondary hover:text-tv-text-primary"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Appointment title"
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Client Name *</label>
                  <input
                    type="text"
                    value={formData.clientName}
                    onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                    placeholder="Client name"
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Client Email</label>
                  <input
                    type="email"
                    value={formData.clientEmail}
                    onChange={(e) => setFormData({ ...formData, clientEmail: e.target.value })}
                    placeholder="client@email.com"
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Assigned Staff</label>
                  <select
                    value={formData.attorneyId}
                    onChange={(e) => setFormData({ ...formData, attorneyId: e.target.value })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select staff...</option>
                    {staffCalendars.map((staff) => (
                      <option key={staff.id} value={staff.id}>
                        {staff.name} ({staff.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Event Type *</label>
                  <select
                    value={formData.eventType}
                    onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    {EVENT_TYPES.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Date *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Start Time *</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">End Time *</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Location Type</label>
                  <select
                    value={formData.locationType}
                    onChange={(e) => setFormData({ ...formData, locationType: e.target.value })}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="office">Office</option>
                    <option value="virtual">Virtual</option>
                    <option value="court">Court</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Office address or meeting link"
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium text-tv-text-primary">Meeting URL</label>
                  <input
                    type="url"
                    value={formData.meetingUrl}
                    onChange={(e) => setFormData({ ...formData, meetingUrl: e.target.value })}
                    placeholder="https://zoom.us/j/..."
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-xs md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes..."
                    rows={3}
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => {
                    setShowAddModal(false)
                    setSelectedAppointment(null)
                    setFormData({
                      title: '',
                      clientName: '',
                      clientEmail: '',
                      attorneyId: '',
                      eventType: 'other',
                      date: '',
                      startTime: '',
                      endTime: '',
                      location: '',
                      locationType: 'office',
                      meetingUrl: '',
                      notes: '',
                    })
                  }}
                  className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAppointment}
                  className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
                >
                  {selectedAppointment ? 'Save Changes' : 'Create Appointment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

