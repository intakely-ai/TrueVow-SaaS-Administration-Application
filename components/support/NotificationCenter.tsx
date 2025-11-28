'use client'

import { useState, useEffect } from 'react'

interface Notification {
  id: string
  type: 'assignment' | 'new_message' | 'status_change' | 'mention'
  message: string
  ticketId?: string
  ticketNumber?: string
  isRead: boolean
  createdAt: string
}

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    async function fetchNotifications() {
      try {
        setLoading(true)
        const response = await fetch('/api/v1/support/notifications?unread_only=true')
        if (!response.ok) throw new Error('Failed to fetch notifications')
        const data = await response.json()
        
        const transformed: Notification[] = (data.notifications || []).map((n: any) => ({
          id: n.notification_id,
          type: n.type,
          message: n.message,
          ticketId: n.ticket_id,
          ticketNumber: n.support_tickets?.ticket_number,
          isRead: n.is_read,
          createdAt: n.created_at,
        }))

        setNotifications(transformed)
        setUnreadCount(transformed.filter(n => !n.isRead).length)
      } catch (error: any) {
        console.error('Error fetching notifications:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchNotifications()
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  async function markAsRead(notificationId: string) {
    try {
      await fetch(`/api/v1/support/notifications?id=${notificationId}`, {
        method: 'PATCH',
      })
      setNotifications(prev => prev.map(n => 
        n.id === notificationId ? { ...n, isRead: true } : n
      ))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (error: any) {
      console.error('Error marking notification as read:', error)
    }
  }

  async function markAllAsRead() {
    try {
      await fetch('/api/v1/support/notifications?mark_all=true', {
        method: 'PATCH',
      })
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
      setUnreadCount(0)
    } catch (error: any) {
      console.error('Error marking all as read:', error)
    }
  }

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button className="relative rounded-full p-2 hover:bg-tv-bg-secondary transition-colors">
        <span className="text-lg">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 h-4 w-4 rounded-full bg-tv-accent-primary text-[10px] font-semibold text-tv-text-primary flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown (TODO: Implement dropdown) */}
      {notifications.length > 0 && (
        <div className="absolute right-0 mt-2 w-80 rounded-lg border border-tv-border bg-tv-bg-secondary shadow-lg z-50">
          <div className="p-3 border-b border-tv-border flex items-center justify-between">
            <h3 className="text-sm font-semibold text-tv-text-primary">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs text-tv-accent-primary hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => markAsRead(notification.id)}
                className={`p-3 border-b border-tv-border cursor-pointer hover:bg-tv-bg-primary transition-colors ${
                  !notification.isRead ? 'bg-tv-accent-primary/5' : ''
                }`}
              >
                <p className="text-xs text-tv-text-primary">{notification.message}</p>
                <p className="text-[10px] text-tv-text-secondary mt-1">
                  {new Date(notification.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

