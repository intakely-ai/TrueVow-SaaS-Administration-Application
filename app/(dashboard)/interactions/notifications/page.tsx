'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Notification {
  id: string
  type: 'system' | 'tenant' | 'billing' | 'support' | 'compliance'
  title: string
  message: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'unread' | 'read' | 'archived'
  createdAt: string
  actionUrl?: string
}

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: 'notif-1',
    type: 'billing',
    title: 'Payment Failed',
    message: 'Payment for Metro Legal Services (INV-2025-002) failed. Insufficient funds.',
    priority: 'high',
    status: 'unread',
    createdAt: '2025-01-19T10:30:00Z',
    actionUrl: '/billing/payments',
  },
  {
    id: 'notif-2',
    type: 'support',
    title: 'New Support Ticket',
    message: 'Coastal Law Firm opened ticket SUP-2025-002: Billing inquiry',
    priority: 'medium',
    status: 'unread',
    createdAt: '2025-01-19T09:15:00Z',
    actionUrl: '/customer-support',
  },
  {
    id: 'notif-3',
    type: 'compliance',
    title: 'Compliance Alert',
    message: 'TCPA consent expired for 3 tenants. Action required.',
    priority: 'urgent',
    status: 'read',
    createdAt: '2025-01-18T14:00:00Z',
    actionUrl: '/settings?tab=compliance',
  },
  {
    id: 'notif-4',
    type: 'tenant',
    title: 'New Tenant Onboarded',
    message: 'Summit Injury Law completed onboarding and is now active.',
    priority: 'low',
    status: 'read',
    createdAt: '2025-01-17T16:00:00Z',
    actionUrl: '/tenants',
  },
]

export default function NotificationCenterPage() {
  const [selectedType, setSelectedType] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')

  const filteredNotifications = MOCK_NOTIFICATIONS.filter((n) => {
    const typeMatch = selectedType === 'all' || n.type === selectedType
    const statusMatch = selectedStatus === 'all' || n.status === selectedStatus
    return typeMatch && statusMatch
  })

  const unreadCount = MOCK_NOTIFICATIONS.filter((n) => n.status === 'unread').length
  const urgentCount = MOCK_NOTIFICATIONS.filter((n) => n.priority === 'urgent').length

  function markAsRead(id: string) {
    // In real implementation, this would update the notification status
    console.log('Mark as read:', id)
  }

  function markAllAsRead() {
    // In real implementation, this would mark all notifications as read
    console.log('Mark all as read')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Notification Center</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Central hub for all system notifications, alerts, and important updates.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={markAllAsRead}
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Mark All Read
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            Settings
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Unread</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{unreadCount}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Urgent</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{urgentCount}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_NOTIFICATIONS.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="flex gap-2">
          <span className="text-xs font-medium text-tv-text-secondary">Type:</span>
          {['all', 'system', 'tenant', 'billing', 'support', 'compliance'].map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedType === type
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {type === 'all' ? 'All' : type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <span className="text-xs font-medium text-tv-text-secondary">Status:</span>
          {['all', 'unread', 'read', 'archived'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedStatus === status
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-2">
        {filteredNotifications.map((notification) => {
          const priorityColor =
            notification.priority === 'urgent'
              ? 'bg-red-500/10 text-red-300'
              : notification.priority === 'high'
              ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
              : notification.priority === 'medium'
              ? 'bg-blue-500/10 text-blue-300'
              : 'bg-tv-bg-primary text-tv-text-secondary'
          const typeIcon =
            notification.type === 'billing'
              ? '💳'
              : notification.type === 'support'
              ? '🎧'
              : notification.type === 'compliance'
              ? '🛡️'
              : notification.type === 'tenant'
              ? '🏢'
              : '⚙️'
          return (
            <div
              key={notification.id}
              className={`rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft ${
                notification.status === 'unread' ? 'bg-tv-accent-primary/5' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="text-xl">{typeIcon}</span>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-tv-text-primary">{notification.title}</h3>
                        <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${priorityColor}`}>
                          {notification.priority.charAt(0).toUpperCase() + notification.priority.slice(1)}
                        </span>
                        {notification.status === 'unread' && (
                          <span className="h-2 w-2 rounded-full bg-tv-accent-primary" />
                        )}
                      </div>
                      <p className="mt-1 text-xs text-tv-text-secondary">{notification.message}</p>
                      <p className="mt-2 text-[11px] text-tv-text-secondary/70">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="ml-4 flex gap-2">
                      {notification.actionUrl && (
                        <Link
                          href={notification.actionUrl}
                          className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                        >
                          View
                        </Link>
                      )}
                      {notification.status === 'unread' && (
                        <button
                          onClick={() => markAsRead(notification.id)}
                          className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                        >
                          Mark Read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

