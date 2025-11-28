'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useWebSocket } from '@/hooks/useWebSocket'
import TypingIndicator from '@/components/support/TypingIndicator'
import PresenceStatus from '@/components/support/PresenceStatus'

interface Channel {
  channel_id: string
  channel_name: string
  channel_slug: string
  channel_description?: string
  channel_type: 'public' | 'private' | 'topic' | 'customer'
  category?: string
  member_count: number
  message_count: number
  created_by_user?: {
    name: string
    email: string
  }
}

interface ChannelMessage {
  message_id: string
  message_text: string
  message_type: 'message' | 'file' | 'system' | 'thread_reply'
  user_id: string
  user?: {
    admin_id: string
    name: string
    email: string
  }
  parent_message_id?: string
  thread_id?: string
  is_edited: boolean
  is_pinned: boolean
  reactions?: Record<string, string[]>
  mentions?: string[]
  attachments?: any[]
  created_at: string
}

interface ChannelMember {
  user_id: string
  role: 'admin' | 'moderator' | 'member'
  user?: {
    admin_id: string
    name: string
    email: string
  }
  last_read_at?: string
}

export default function ChannelDetailPage() {
  const params = useParams()
  const router = useRouter()
  const channelId = params.channel_id as string
  const [channel, setChannel] = useState<Channel | null>(null)
  const [messages, setMessages] = useState<ChannelMessage[]>([])
  const [members, setMembers] = useState<ChannelMember[]>([])
  const [loading, setLoading] = useState(true)
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)

  // WebSocket connection
  const { socket, isConnected, joinRoom, leaveRoom, sendTyping } = useWebSocket({
    autoConnect: true,
    token: typeof window !== 'undefined' ? localStorage.getItem('supabase.auth.token') || undefined : undefined,
  })

  // Fetch channel details
  useEffect(() => {
    async function fetchChannel() {
      try {
        setLoading(true)
        const response = await fetch(`/api/v1/team-chat/channels/${channelId}`)
        if (!response.ok) throw new Error('Failed to fetch channel')
        const data = await response.json()
        setChannel(data.channel)
      } catch (error: any) {
        console.error('Error fetching channel:', error)
      } finally {
        setLoading(false)
      }
    }

    if (channelId) {
      fetchChannel()
    }
  }, [channelId])

  // Fetch messages
  useEffect(() => {
    async function fetchMessages() {
      try {
        const response = await fetch(`/api/v1/team-chat/channels/${channelId}/messages`)
        if (!response.ok) throw new Error('Failed to fetch messages')
        const data = await response.json()
        setMessages(data.messages || [])
      } catch (error: any) {
        console.error('Error fetching messages:', error)
      }
    }

    if (channelId) {
      fetchMessages()
    }
  }, [channelId])

  // Fetch members
  useEffect(() => {
    async function fetchMembers() {
      try {
        const response = await fetch(`/api/v1/team-chat/channels/${channelId}/members`)
        if (!response.ok) return // Endpoint may not exist yet
        const data = await response.json()
        setMembers(data.members || [])
      } catch (error: any) {
        // Silently fail if endpoint doesn't exist
      }
    }

    if (channelId) {
      fetchMembers()
    }
  }, [channelId])

  // WebSocket: Join channel room
  useEffect(() => {
    if (isConnected && channelId) {
      joinRoom(channelId, 'team_channel')

      // Listen for new messages
      if (socket) {
        const handleNewMessage = (data: { channelId: string; message: ChannelMessage }) => {
          if (data.channelId === channelId) {
            setMessages(prev => [...prev, data.message])
          }
        }

        socket.on('message_received', handleNewMessage)

        return () => {
          socket.off('message_received', handleNewMessage)
          leaveRoom(channelId, 'team_channel')
        }
      }
    }
  }, [isConnected, channelId, socket, joinRoom, leaveRoom])

  // Send message
  async function handleSendMessage() {
    if (!messageText.trim() || !channelId) return

    try {
      setSending(true)
      const response = await fetch(`/api/v1/team-chat/channels/${channelId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message_text: messageText,
        }),
      })

      if (!response.ok) throw new Error('Failed to send message')

      const data = await response.json()
      setMessages(prev => [...prev, data.message])
      setMessageText('')
    } catch (error: any) {
      console.error('Error sending message:', error)
      alert('Failed to send message: ' + error.message)
    } finally {
      setSending(false)
    }
  }

  // Handle typing
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  function handleTyping() {
    if (!isConnected) return

    sendTyping(channelId, 'team_channel', true)

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(channelId, 'team_channel', false)
    }, 3000)
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading channel...</p>
      </div>
    )
  }

  if (!channel) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Channel not found</p>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      {/* Header */}
      <div className="border-b border-tv-border bg-tv-bg-secondary p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/team-chat"
              className="text-xs text-tv-text-secondary hover:text-tv-text-primary"
            >
              ← Back to Channels
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-tv-text-primary">#{channel.channel_name}</h1>
              {channel.channel_description && (
                <p className="text-xs text-tv-text-secondary">{channel.channel_description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-tv-text-secondary">
            <span>{channel.member_count} members</span>
            <span>{channel.message_count} messages</span>
            {isConnected && (
              <span className="flex items-center gap-1">
                <div className="h-2 w-2 rounded-full bg-emerald-500" />
                Connected
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8 text-sm text-tv-text-secondary">
            No messages yet. Start the conversation below.
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.message_id} className="flex gap-3">
              <div className="flex-shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-tv-accent-primary/20 text-xs font-semibold text-tv-accent-primary">
                  {message.user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-tv-text-primary">
                    {message.user?.name || 'Unknown'}
                  </span>
                  <span className="text-[10px] text-tv-text-secondary">
                    {new Date(message.created_at).toLocaleString()}
                  </span>
                  {message.is_pinned && (
                    <span className="rounded-pill bg-amber-500/20 border border-amber-500/30 px-2 py-[2px] text-[10px] font-medium text-amber-400">
                      📌 Pinned
                    </span>
                  )}
                  {message.is_edited && (
                    <span className="text-[10px] text-tv-text-secondary italic">(edited)</span>
                  )}
                </div>
                <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-3">
                  <p className="text-sm whitespace-pre-wrap text-tv-text-primary">
                    {message.message_text}
                  </p>
                  {message.attachments && message.attachments.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {message.attachments.map((att: any, idx: number) => (
                        <a
                          key={idx}
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs text-tv-accent-primary hover:underline"
                        >
                          📎 {att.filename || 'Attachment'}
                        </a>
                      ))}
                    </div>
                  )}
                  <MessageReactions
                    channelId={channelId}
                    messageId={message.message_id}
                    reactions={message.reactions}
                    currentUserId="00000000-0000-0000-0000-000000000000" // TODO: Get from session
                  />
                </div>
              </div>
            </div>
          ))
        )}
        {/* Typing Indicator */}
        <TypingIndicator ticketId={channelId} contextType="team_channel" />
      </div>

      {/* Message Input */}
      <div className="border-t border-tv-border bg-tv-bg-secondary p-4">
        <textarea
          value={messageText}
          onChange={(e) => {
            setMessageText(e.target.value)
            handleTyping()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              handleSendMessage()
            }
          }}
          placeholder="Type a message... (Cmd/Ctrl + Enter to send)"
          className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
          rows={3}
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-tv-text-secondary">
            Press Cmd/Ctrl + Enter to send
          </span>
          <button
            onClick={handleSendMessage}
            disabled={sending || !messageText.trim()}
            className="rounded-lg bg-tv-accent-primary px-4 py-2 text-xs font-medium text-tv-text-primary hover:bg-tv-accent-primary/90 disabled:opacity-50"
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}

