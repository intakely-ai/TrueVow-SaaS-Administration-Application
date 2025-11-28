/**
 * React Hook for WebSocket Connection
 * Manages Socket.io client connection
 */

import { useEffect, useRef, useState, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { adminSupabase } from '@/lib/supabaseClient'

interface UseWebSocketOptions {
  token?: string
  autoConnect?: boolean
}

interface UseWebSocketReturn {
  socket: Socket | null
  isConnected: boolean
  error: string | null
  joinRoom: (roomId: string, roomType: string) => void
  leaveRoom: (roomId: string, roomType: string) => void
  sendTyping: (contextId: string, contextType: string, isTyping: boolean) => void
  markMessageRead: (messageId: string, messageType: string) => void
  updatePresence: (status: string, statusMessage?: string) => void
  disconnect: () => void
}

export function useWebSocket(options: UseWebSocketOptions = {}): UseWebSocketReturn {
  const { token, autoConnect = true } = options
  const [socket, setSocket] = useState<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!autoConnect) return

    let authToken = token
    let socketInstance: Socket | null = null

    // Get token from Supabase session if not provided
    async function initializeSocket() {
      if (!authToken && typeof window !== 'undefined') {
        try {
          const { data: { session } } = await adminSupabase.auth.getSession()
          if (session?.access_token) {
            authToken = session.access_token
          }
        } catch (error) {
          console.error('Error getting session:', error)
        }
      }

      if (!authToken) {
        console.warn('[WebSocket] No auth token available, skipping connection')
        return
      }

      const socketUrl = process.env.NEXT_PUBLIC_WEBSOCKET_URL || (typeof window !== 'undefined' ? window.location.origin : '') + '/api/websocket'

      socketInstance = io(socketUrl, {
        auth: { token: authToken },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      })

      socketInstance.on('connect', () => {
        console.log('[WebSocket] Connected')
        setIsConnected(true)
        setError(null)
      })

      socketInstance.on('disconnect', () => {
        console.log('[WebSocket] Disconnected')
        setIsConnected(false)
      })

      socketInstance.on('connect_error', (err) => {
        console.error('[WebSocket] Connection error:', err)
        setError(err.message)
        setIsConnected(false)
      })

      socketInstance.on('reconnect', () => {
        console.log('[WebSocket] Reconnected')
        setIsConnected(true)
        setError(null)
      })

      socketRef.current = socketInstance
      setSocket(socketInstance)
    }

    initializeSocket()

    return () => {
      if (socketInstance) {
        socketInstance.close()
        socketRef.current = null
      }
    }
  }, [autoConnect, token])

  const joinRoom = useCallback((roomId: string, roomType: string) => {
    if (!socketRef.current || !isConnected) return
    socketRef.current.emit('join_room', { roomId, roomType })
  }, [isConnected])

  const leaveRoom = useCallback((roomId: string, roomType: string) => {
    if (!socketRef.current || !isConnected) return
    socketRef.current.emit('leave_room', { roomId, roomType })
  }, [isConnected])

  const sendTyping = useCallback((contextId: string, contextType: string, isTyping: boolean) => {
    if (!socketRef.current || !isConnected) return
    
    if (isTyping) {
      socketRef.current.emit('typing_start', { contextId, contextType })
    } else {
      socketRef.current.emit('typing_stop', { contextId, contextType })
    }
  }, [isConnected])

  const markMessageRead = useCallback((messageId: string, messageType: string) => {
    if (!socketRef.current || !isConnected) return
    socketRef.current.emit('message_read', { messageId, messageType })
  }, [isConnected])

  const updatePresence = useCallback((status: string, statusMessage?: string) => {
    if (!socketRef.current || !isConnected) return
    socketRef.current.emit('presence_update', { status, statusMessage })
  }, [isConnected])

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close()
      socketRef.current = null
      setSocket(null)
      setIsConnected(false)
    }
  }, [])

  return {
    socket,
    isConnected,
    error,
    joinRoom,
    leaveRoom,
    sendTyping,
    markMessageRead,
    updatePresence,
    disconnect,
  }
}

