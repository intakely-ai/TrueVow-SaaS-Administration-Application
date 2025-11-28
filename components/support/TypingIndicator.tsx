'use client'

import { useEffect, useState, useRef } from 'react'
import { useWebSocket } from '@/hooks/useWebSocket'

interface TypingIndicatorProps {
  ticketId: string
  contextType?: 'support_ticket' | 'team_channel' | 'direct_message'
}

export default function TypingIndicator({ ticketId, contextType = 'support_ticket' }: TypingIndicatorProps) {
  const { socket, isConnected, sendTyping } = useWebSocket({ autoConnect: true })
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set())
  const [isTyping, setIsTyping] = useState(false)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!socket || !isConnected) return

    // Listen for typing events
    const handleUserTyping = (data: { userId: string; contextId: string; isTyping: boolean }) => {
      if (data.contextId !== ticketId) return

      setTypingUsers((prev) => {
        const next = new Set(prev)
        if (data.isTyping) {
          next.add(data.userId)
        } else {
          next.delete(data.userId)
        }
        return next
      })
    }

    socket.on('user_typing', handleUserTyping)

    return () => {
      socket.off('user_typing', handleUserTyping)
    }
  }, [socket, isConnected, ticketId])

  // Handle local typing
  const handleTyping = () => {
    if (!isConnected) return

    setIsTyping(true)
    sendTyping(ticketId, contextType, true)

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    // Stop typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
      sendTyping(ticketId, contextType, false)
    }, 3000)
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
      if (isTyping) {
        sendTyping(ticketId, contextType, false)
      }
    }
  }, [])

  if (typingUsers.size === 0) return null

  return (
    <div className="flex items-center gap-2 px-4 py-2 text-xs text-tv-text-secondary">
      <div className="flex gap-1">
        <span className="h-1 w-1 animate-bounce rounded-full bg-tv-accent-primary [animation-delay:-0.3s]" />
        <span className="h-1 w-1 animate-bounce rounded-full bg-tv-accent-primary [animation-delay:-0.15s]" />
        <span className="h-1 w-1 animate-bounce rounded-full bg-tv-accent-primary" />
      </div>
      <span>
        {typingUsers.size === 1 ? 'Someone is' : `${typingUsers.size} people are`} typing...
      </span>
    </div>
  )
}

// Export hook for use in text inputs
export function useTypingIndicator(ticketId: string, contextType = 'support_ticket') {
  const { sendTyping, isConnected } = useWebSocket({ autoConnect: true })
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const handleTyping = () => {
    if (!isConnected) return

    sendTyping(ticketId, contextType, true)

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(ticketId, contextType, false)
    }, 3000)
  }

  return { handleTyping }
}

