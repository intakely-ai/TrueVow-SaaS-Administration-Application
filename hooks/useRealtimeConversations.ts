import { useState, useEffect, useRef } from 'react'

interface Conversation {
  id: string
  ticketNumber: string
  tenantId: string
  firmName: string
  subject: string
  lastMessage: string
  lastMessageAt: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  assignedTo?: string
  assignedToName?: string
  unreadCount: number
  channel: 'email' | 'chat' | 'call' | 'sms' | 'facebook' | 'form'
  tags?: string[]
}

interface UseRealtimeConversationsOptions {
  filter?: 'all' | 'open' | 'in_progress' | 'resolved'
  pollInterval?: number // milliseconds
  enabled?: boolean
}

/**
 * Hook for real-time conversation updates using polling
 * 
 * Polls the API at regular intervals to get updated conversation list
 * Can be extended to use WebSocket in the future
 */
export function useRealtimeConversations(options: UseRealtimeConversationsOptions = {}) {
  const { filter = 'all', pollInterval = 3000, enabled = true } = options
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const lastFetchRef = useRef<number>(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  async function fetchConversations() {
    try {
      const params = new URLSearchParams()
      if (filter !== 'all') {
        params.append('status', filter)
      }

      const response = await fetch(`/api/v1/support/tickets?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch conversations')
      const data = await response.json()

      // Transform to conversation format
      const transformed: Conversation[] = (data.tickets || []).map((t: any) => ({
        id: t.ticket_id || t.id,
        ticketNumber: t.ticket_number,
        tenantId: t.tenant_id,
        firmName: t.core_tenants?.firm_name || 'Unknown',
        subject: t.subject,
        lastMessage: t.description || 'No messages yet',
        lastMessageAt: t.updated_at || t.created_at,
        status: t.status || t.ticket_status,
        priority: t.priority,
        assignedTo: t.assigned_to || undefined,
        assignedToName: t.assigned_to_user
          ? `${t.assigned_to_user.first_name} ${t.assigned_to_user.last_name}`.trim()
          : undefined,
        unreadCount: 0, // TODO: Calculate unread count
        channel: t.channel || 'email',
        tags: (t.tags as string[]) || [],
      }))

      setConversations(transformed)
      setError(null)
      lastFetchRef.current = Date.now()
    } catch (err: any) {
      console.error('Error fetching conversations:', err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Initial fetch
    fetchConversations()

    // Set up polling if enabled
    if (enabled && pollInterval > 0) {
      intervalRef.current = setInterval(() => {
        fetchConversations()
      }, pollInterval)

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current)
        }
      }
    }
  }, [filter, pollInterval, enabled])

  // Manual refresh function
  const refresh = () => {
    setLoading(true)
    fetchConversations()
  }

  return {
    conversations,
    loading,
    error,
    refresh,
    lastFetchTime: lastFetchRef.current,
  }
}
