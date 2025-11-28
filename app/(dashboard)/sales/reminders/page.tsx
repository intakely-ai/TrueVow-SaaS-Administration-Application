'use client'

import { useEffect, useState } from 'react'
import { formatDate } from '@/lib/utils/formatters'

interface Reminder {
  reminder_id: string
  lead_id: string
  reminder_type: string
  reminder_message: string
  due_date: string
  reminder_status: string
  leads?: {
    firm_name: string
    contact_name: string
  }
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pending' | 'overdue'>('all')

  useEffect(() => {
    fetchReminders()
  }, [filter])

  async function fetchReminders() {
    try {
      const url = filter === 'all' 
        ? '/api/v1/sales/reminders'
        : `/api/v1/sales/reminders?status=${filter === 'overdue' ? 'pending' : filter}`
      
      const response = await fetch(url)
      const data = await response.json()
      
      let filtered = data.reminders || []
      
      // Filter overdue if needed
      if (filter === 'overdue') {
        const now = new Date()
        filtered = filtered.filter((r: Reminder) => {
          const dueDate = new Date(r.due_date)
          return r.reminder_status === 'pending' && dueDate < now
        })
      }
      
      setReminders(filtered)
    } catch (error) {
      console.error('Error fetching reminders:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-tv-accent-primary border-r-transparent"></div>
          <p className="mt-4 text-tv-text-secondary">Loading...</p>
        </div>
      </div>
    )
  }

  const pending = reminders.filter(r => r.reminder_status === 'pending').length
  const overdue = reminders.filter(r => {
    const dueDate = new Date(r.due_date)
    return r.reminder_status === 'pending' && dueDate < new Date()
  }).length

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Sales Reminders
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage automated reminders and follow-ups
          </p>
        </div>
        <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
          + Create Reminder
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Pending
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-warning">
            {pending}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Overdue
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-danger">
            {overdue}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'all'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('pending')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'pending'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Pending
        </button>
        <button
          onClick={() => setFilter('overdue')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'overdue'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Overdue
        </button>
      </div>

      {/* Reminders Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Lead
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Message
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Due Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {reminders.length > 0 ? (
                reminders.map((reminder, idx) => {
                  const isOverdue = new Date(reminder.due_date) < new Date() && reminder.reminder_status === 'pending'
                  return (
                    <tr
                      key={reminder.reminder_id}
                      className={`border-t border-tv-border transition-colors ${
                        idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                      } hover:bg-tv-accent-primary/5 ${isOverdue ? 'bg-tv-accent-danger/5' : ''}`}
                    >
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                        {reminder.leads?.firm_name || 'N/A'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                        {reminder.reminder_type.replace('_', ' ')}
                      </td>
                      <td className="px-6 py-3 text-sm text-tv-text-secondary">
                        <div className="max-w-xs truncate">{reminder.reminder_message}</div>
                      </td>
                      <td className={`whitespace-nowrap px-6 py-3 text-sm ${isOverdue ? 'text-tv-accent-danger font-semibold' : 'text-tv-text-secondary'}`}>
                        {formatDate(reminder.due_date)}
                        {isOverdue && ' (Overdue)'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3 text-sm">
                        <span
                          className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                            reminder.reminder_status === 'completed'
                              ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                              : reminder.reminder_status === 'sent'
                              ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                              : isOverdue
                              ? 'bg-tv-accent-danger/10 text-tv-accent-danger'
                              : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                          }`}
                        >
                          {reminder.reminder_status}
                        </span>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                  >
                    No reminders found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

