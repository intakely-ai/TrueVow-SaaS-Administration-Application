/**
 * WebSocket Server for Real-time Communication
 * Uses Socket.io for WebSocket connections
 */

import { Server as HTTPServer } from 'http'
import { Server as SocketIOServer, Socket } from 'socket.io'
import { adminSupabase } from '@/lib/supabaseClient'

interface AuthenticatedSocket extends Socket {
  userId?: string
  userEmail?: string
}

let io: SocketIOServer | null = null

/**
 * Initialize WebSocket server
 */
export function initWebSocketServer(httpServer: HTTPServer) {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    path: '/api/websocket',
  })

  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '')
      
      if (!token) {
        return next(new Error('Authentication token required'))
      }

      // Verify token with Supabase
      const { data: { user }, error } = await adminSupabase.auth.getUser(token)
      
      if (error || !user) {
        return next(new Error('Invalid authentication token'))
      }

      // Get admin user details
      const { data: adminUser } = await adminSupabase
        .from('system_admin_users')
        .select('admin_id, email, name')
        .eq('email', user.email)
        .single()

      if (!adminUser) {
        return next(new Error('User not found'))
      }

      socket.userId = adminUser.admin_id
      socket.userEmail = adminUser.email

      next()
    } catch (error: any) {
      next(new Error('Authentication failed: ' + error.message))
    }
  })

  // Connection handling
  io.on('connection', async (socket: AuthenticatedSocket) => {
    const userId = socket.userId!
    const socketId = socket.id

    console.log(`[WebSocket] User ${userId} connected: ${socketId}`)

    // Register connection in database
    await adminSupabase.from('support_websocket_connections').insert({
      user_id: userId,
      socket_id: socketId,
      is_active: true,
    })

    // Update user presence
    await adminSupabase
      .from('system_user_presence')
      .upsert({
        user_id: userId,
        status: 'online',
        last_seen_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      })

    // Broadcast user online status
    socket.broadcast.emit('user_online', { userId, status: 'online' })

    // Handle joining rooms (tickets, channels)
    socket.on('join_room', async (data: { roomId: string; roomType: string }) => {
      const { roomId, roomType } = data
      const room = `${roomType}:${roomId}`
      
      socket.join(room)
      
      // Update connection room
      await adminSupabase
        .from('support_websocket_connections')
        .update({ room_id: room })
        .eq('socket_id', socketId)
        .eq('is_active', true)

      console.log(`[WebSocket] User ${userId} joined room: ${room}`)
    })

    // Handle leaving rooms
    socket.on('leave_room', async (data: { roomId: string; roomType: string }) => {
      const { roomId, roomType } = data
      const room = `${roomType}:${roomId}`
      
      socket.leave(room)
      console.log(`[WebSocket] User ${userId} left room: ${room}`)
    })

    // Handle typing indicators
    socket.on('typing_start', async (data: { contextId: string; contextType: string }) => {
      const { contextId, contextType } = data
      
      // Store typing indicator
      await adminSupabase.from('support_typing_indicators').upsert({
        user_id: userId,
        context_id: contextId,
        context_type: contextType,
        is_typing: true,
        expires_at: new Date(Date.now() + 10000).toISOString(), // 10 seconds
      }, {
        onConflict: 'user_id,context_id,context_type',
      })

      // Broadcast to room
      const room = `${contextType}:${contextId}`
      socket.to(room).emit('user_typing', {
        userId,
        contextId,
        isTyping: true,
      })
    })

    socket.on('typing_stop', async (data: { contextId: string; contextType: string }) => {
      const { contextId, contextType } = data
      
      // Remove typing indicator
      await adminSupabase
        .from('support_typing_indicators')
        .update({ is_typing: false })
        .eq('user_id', userId)
        .eq('context_id', contextId)
        .eq('context_type', contextType)

      // Broadcast to room
      const room = `${contextType}:${contextId}`
      socket.to(room).emit('user_typing', {
        userId,
        contextId,
        isTyping: false,
      })
    })

    // Handle read receipts
    socket.on('message_read', async (data: { messageId: string; messageType: string }) => {
      const { messageId, messageType } = data
      
      // Store read receipt
      await adminSupabase.from('support_read_receipts').upsert({
        message_id: messageId,
        message_type: messageType,
        user_id: userId,
        read_at: new Date().toISOString(),
      }, {
        onConflict: 'message_id,user_id',
      })

      // Broadcast read receipt
      socket.broadcast.emit('read_receipt', {
        messageId,
        userId,
        readAt: new Date().toISOString(),
      })
    })

    // Handle new messages (broadcast to room)
    socket.on('new_message', (data: { roomId: string; roomType: string; message: any }) => {
      const { roomId, roomType, message } = data
      const room = `${roomType}:${roomId}`
      
      io!.to(room).emit('message_received', {
        roomId,
        message,
        senderId: userId,
      })
    })

    // Handle presence updates
    socket.on('presence_update', async (data: { status: string; statusMessage?: string }) => {
      const { status, statusMessage } = data
      
      await adminSupabase
        .from('system_user_presence')
        .upsert({
          user_id: userId,
          status,
          status_message: statusMessage,
          last_seen_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id',
        })

      socket.broadcast.emit('presence_updated', {
        userId,
        status,
        statusMessage,
      })
    })

    // Heartbeat
    socket.on('heartbeat', async () => {
      await adminSupabase
        .from('support_websocket_connections')
        .update({ last_heartbeat: new Date().toISOString() })
        .eq('socket_id', socketId)
        .eq('is_active', true)

      await adminSupabase
        .from('system_user_presence')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('user_id', userId)
    })

    // Handle disconnection
    socket.on('disconnect', async () => {
      console.log(`[WebSocket] User ${userId} disconnected: ${socketId}`)

      // Mark connection as inactive
      await adminSupabase
        .from('support_websocket_connections')
        .update({
          is_active: false,
          disconnected_at: new Date().toISOString(),
        })
        .eq('socket_id', socketId)

      // Update presence (wait 30s before marking offline)
      setTimeout(async () => {
        const { data: activeConnections } = await adminSupabase
          .from('support_websocket_connections')
          .select('connection_id')
          .eq('user_id', userId)
          .eq('is_active', true)
          .limit(1)

        if (!activeConnections || activeConnections.length === 0) {
          await adminSupabase
            .from('system_user_presence')
            .update({ status: 'offline' })
            .eq('user_id', userId)

          socket.broadcast.emit('user_offline', { userId })
        }
      }, 30000) // 30 seconds grace period
    })
  })

  return io
}

/**
 * Get WebSocket server instance
 */
export function getWebSocketServer(): SocketIOServer | null {
  return io
}

/**
 * Broadcast message to room
 */
export function broadcastToRoom(roomType: string, roomId: string, event: string, data: any) {
  if (!io) return
  
  const room = `${roomType}:${roomId}`
  io.to(room).emit(event, data)
}

/**
 * Send message to specific user
 */
export function sendToUser(userId: string, event: string, data: any) {
  if (!io) return
  
  io.to(`user:${userId}`).emit(event, data)
}

