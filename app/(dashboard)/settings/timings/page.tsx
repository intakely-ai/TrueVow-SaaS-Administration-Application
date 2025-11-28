'use client'

import Link from 'next/link'
import { useState } from 'react'

interface BusinessHours {
  day: string
  enabled: boolean
  startTime: string
  endTime: string
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export default function LawFirmTimingsPage() {
  const [timezone, setTimezone] = useState('America/Los_Angeles')
  const [businessHours, setBusinessHours] = useState<BusinessHours[]>([
    { day: 'Monday', enabled: true, startTime: '09:00', endTime: '17:00' },
    { day: 'Tuesday', enabled: true, startTime: '09:00', endTime: '17:00' },
    { day: 'Wednesday', enabled: true, startTime: '09:00', endTime: '17:00' },
    { day: 'Thursday', enabled: true, startTime: '09:00', endTime: '17:00' },
    { day: 'Friday', enabled: true, startTime: '09:00', endTime: '17:00' },
    { day: 'Saturday', enabled: false, startTime: '09:00', endTime: '17:00' },
    { day: 'Sunday', enabled: false, startTime: '09:00', endTime: '17:00' },
  ])

  function updateBusinessHours(day: string, updates: Partial<BusinessHours>) {
    setBusinessHours((prev) =>
      prev.map((bh) => (bh.day === day ? { ...bh, ...updates } : bh)),
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/settings" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Settings
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">Law Firm Timings</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">Business Hours & Availability</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Configure business hours, time zones, and availability windows for intake scheduling.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Cancel
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            Save Changes
          </button>
        </div>
      </div>

      {/* Timezone Selection */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-tv-text-primary">Timezone</h2>
        <p className="mt-1 text-xs text-tv-text-secondary">
          Select the primary timezone for this law firm. This affects scheduling and availability windows.
        </p>
        <div className="mt-4">
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full max-w-md rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
          >
            <option value="America/Los_Angeles">Pacific Time (PT)</option>
            <option value="America/Denver">Mountain Time (MT)</option>
            <option value="America/Chicago">Central Time (CT)</option>
            <option value="America/New_York">Eastern Time (ET)</option>
          </select>
        </div>
      </div>

      {/* Business Hours */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-tv-text-primary">Business Hours</h2>
        <p className="mt-1 text-xs text-tv-text-secondary">
          Set standard business hours for each day of the week. Disabled days will not accept appointments.
        </p>
        <div className="mt-4 space-y-3">
          {businessHours.map((bh) => (
            <div
              key={bh.day}
              className="flex items-center gap-4 rounded-lg border border-tv-border bg-tv-bg-primary p-4"
            >
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={bh.enabled}
                  onChange={(e) => updateBusinessHours(bh.day, { enabled: e.target.checked })}
                  className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                />
                <label className="w-24 text-sm font-medium text-tv-text-primary">{bh.day}</label>
              </div>
              {bh.enabled && (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={bh.startTime}
                    onChange={(e) => updateBusinessHours(bh.day, { startTime: e.target.value })}
                    className="rounded-md border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                  <span className="text-sm text-tv-text-secondary">to</span>
                  <input
                    type="time"
                    value={bh.endTime}
                    onChange={(e) => updateBusinessHours(bh.day, { endTime: e.target.value })}
                    className="rounded-md border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
              )}
              {!bh.enabled && (
                <span className="text-xs text-tv-text-secondary">Closed</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Availability Windows */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-tv-text-primary">Availability Windows</h2>
        <p className="mt-1 text-xs text-tv-text-secondary">
          Configure special availability windows for intake calls and appointments (e.g., lunch breaks, after-hours
          availability).
        </p>
        <div className="mt-4">
          <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
            + Add Availability Window
          </button>
        </div>
      </div>
    </div>
  )
}

