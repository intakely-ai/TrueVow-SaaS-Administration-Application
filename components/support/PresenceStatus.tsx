'use client'

import { useEffect, useState } from 'react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { adminSupabase } from '@/lib/supabaseClient'

interface PresenceStatusProps {
  userId: string
  showName?: boolean
}

export default function PresenceStatus({ userId, showName = false }: PresenceStatusProps) {
  const { socket, isConnected } = useWebSocket({ autoConnect: true })
  const [presence, setPresence] = useState<{ status: string; statusMessage?: string } | null>(null)

  useEffect(() => {
    if (!socket || !isConnected) return

    // Listen for presence updates
    const handlePresenceUpdate = (data: { userId: string; status: string; statusMessage?: string }) => {
      if (data.userId !== userId) return
      setPresence({ status: data.status, statusMessage: data.statusMessage })
    }

    socket.on('presence_updated', handlePresenceUpdate)
    socket.on('user_online', handlePresenceUpdate)
    socket.on('user_offline', (data: { userId: string }) => {
      if (data.userId === userId) {
        setPresence({ status: 'offline' })
      }
    })

    // Fetch initial presence
    fetchPresence()

    return () => {
      socket.off('presence_updated', handlePresenceUpdate)
      socket.off('user_online', handlePresenceUpdate)
      socket.off('user_offline', handlePresenceUpdate)
    }
  }, [socket, isConnected, userId])

  async function fetchPresence() {
    try {
      const { data, error } = await adminSupabase
        .from('system_user_presence')
        .select('status, status_message')
        .eq('user_id', userId)
        .single()

      if (error && error.code !== 'PGRST116') throw error // PGRST116 = not found

      if (data) {
        setPresence({ status: data.status, statusMessage: data.status_message || undefined })
      } else {
        setPresence({ status: 'offline' })
      }
    } catch (error: any) {
      console.error('Error fetching presence:', error)
      setPresence({ status: 'offline' })
    }
  }

  const statusColor = {
    online: 'bg-emerald-500',
    away: 'bg-yellow-500',
    busy: 'bg-red-500',
    offline: 'bg-gray-400',
  }[presence?.status || 'offline']

  const statusLabel = {
    online: 'Online',
    away: 'Away',
    busy: 'Busy',
    offline: 'Offline',
  }[presence?.status || 'offline']

  return (
    <div className="flex items-center gap-2">
      <div className={`h-2 w-2 rounded-full ${statusColor}`} title={statusLabel} />
      {showName && presence?.statusMessage && (
        <span className="text-xs text-tv-text-secondary">{presence.statusMessage}</span>
      )}
    </div>
  )
}

