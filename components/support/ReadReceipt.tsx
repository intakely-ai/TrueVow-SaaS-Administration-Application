'use client'

import { useEffect, useState } from 'react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { adminSupabase } from '@/lib/supabaseClient'

interface ReadReceiptProps {
  messageId: string
  messageType: 'support_message' | 'channel_message' | 'direct_message'
}

interface ReadReceipt {
  userId: string
  userName: string
  readAt: string
}

export default function ReadReceipt({ messageId, messageType }: ReadReceiptProps) {
  const { socket, isConnected, markMessageRead } = useWebSocket({ autoConnect: true })
  const [readReceipts, setReadReceipts] = useState<ReadReceipt[]>([])
  const [isRead, setIsRead] = useState(false)

  useEffect(() => {
    if (!socket || !isConnected) return

    // Listen for read receipt events
    const handleReadReceipt = (data: { messageId: string; userId: string; readAt: string }) => {
      if (data.messageId !== messageId) return

      // Fetch user details and update receipts
      fetchReadReceipts()
    }

    socket.on('read_receipt', handleReadReceipt)

    // Mark as read when component mounts (user viewed the message)
    markMessageRead(messageId, messageType)

    return () => {
      socket.off('read_receipt', handleReadReceipt)
    }
  }, [socket, isConnected, messageId, messageType, markMessageRead])

  useEffect(() => {
    fetchReadReceipts()
  }, [messageId, messageType])

  async function fetchReadReceipts() {
    try {
      const { data, error } = await adminSupabase
        .from('support_read_receipts')
        .select(`
          user_id,
          read_at,
          system_admin_users (
            admin_id,
            name
          )
        `)
        .eq('message_id', messageId)
        .eq('message_type', messageType)
        .order('read_at', { ascending: false })

      if (error) throw error

      const receipts: ReadReceipt[] = (data || []).map((r: any) => ({
        userId: r.user_id,
        userName: r.system_admin_users?.name || 'Unknown',
        readAt: r.read_at,
      }))

      setReadReceipts(receipts)
      setIsRead(receipts.length > 0)
    } catch (error: any) {
      console.error('Error fetching read receipts:', error)
    }
  }

  if (!isRead || readReceipts.length === 0) return null

  return (
    <div className="mt-1 flex items-center gap-1 text-[10px] text-tv-text-secondary">
      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
      <span>
        Read by {readReceipts.length === 1 ? readReceipts[0].userName : `${readReceipts.length} people`}
      </span>
    </div>
  )
}

