'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import ConversationThread from '@/components/support/ConversationThread'
import TeamMemberSelect from '@/components/support/TeamMemberSelect'
import QuickAssign from '@/components/support/QuickAssign'
import QuickTag from '@/components/support/QuickTag'
import SLAIndicator from '@/components/support/SLAIndicator'
import CustomerProfile from '@/components/support/CustomerProfile'
import AuthGuard from '@/components/auth/AuthGuard'
import AddParticipant from '@/components/support/AddParticipant'
import AIResponseSuggestion from '@/components/support/AIResponseSuggestion'
import TypingIndicator from '@/components/support/TypingIndicator'
import ReadReceipt from '@/components/support/ReadReceipt'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useTypingIndicator } from '@/components/support/TypingIndicator'
import { useKeyboardShortcuts, createInboxShortcuts } from '@/hooks/useKeyboardShortcuts'
import EmailTemplateSelector from '@/components/support/EmailTemplateSelector'
import CollisionIndicator from '@/components/support/CollisionIndicator'

interface Message {
  id: string
  messageText: string
  messageType: 'reply' | 'note' | 'call' | 'sms' | 'chat' | 'facebook'
  senderId?: string
  senderEmail?: string
  senderName: string
  isInternal: boolean
  attachments?: any[]
  createdAt: string
}

interface Conversation {
  id: string
  ticketNumber: string
  tenantId: string
  firmName: string
  subject: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  assignedTo?: string
  assignedToName?: string
  channel: 'email' | 'chat' | 'call' | 'sms' | 'facebook' | 'form'
  messages: Message[]
}

function ConversationDetailContent() {
  const params = useParams()
  const router = useRouter()
  const conversationId = params.id as string
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [loading, setLoading] = useState(true)
  const [replying, setReplying] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [participants, setParticipants] = useState<string[]>([])
  const [aiSuggestion, setAiSuggestion] = useState<any>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [escalating, setEscalating] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const [activeUsers, setActiveUsers] = useState<any[]>([])
  const replyTextareaRef = useRef<HTMLTextAreaElement>(null)

  // WebSocket connection
  const { socket, isConnected, joinRoom, leaveRoom, markMessageRead } = useWebSocket({
    autoConnect: true,
    // TODO: Get token from session
    token: typeof window !== 'undefined' ? localStorage.getItem('supabase.auth.token') || undefined : undefined,
  })

  // Typing indicator hook
  const { handleTyping } = useTypingIndicator(conversationId, 'support_ticket')

  // Fetch conversation details (initial load + WebSocket updates)
  useEffect(() => {
    async function fetchConversation() {
      try {
        setLoading(true)
        const response = await fetch(`/api/v1/support/tickets/${conversationId}`)
        if (!response.ok) throw new Error('Failed to fetch conversation')
        const data = await response.json()

        // Fetch messages
        const messagesResponse = await fetch(`/api/v1/support/tickets/${conversationId}/messages`)
        const messagesData = messagesResponse.ok ? await messagesResponse.json() : { messages: [] }

        // Fetch tags
        const tagsResponse = await fetch(`/api/v1/support/tickets/${conversationId}/tags`)
        const tagsData = tagsResponse.ok ? await tagsResponse.json() : { tags: [] }

        // Fetch participants
        const participantsResponse = await fetch(`/api/v1/support/tickets/${conversationId}/participants`)
        const participantsData = participantsResponse.ok ? await participantsResponse.json() : { participants: [] }
        setParticipants((participantsData.participants || []).map((p: any) => p.user_id || p.system_admin_users?.admin_id))

        const conversationData = {
          id: data.ticket.ticket_id,
          ticketNumber: data.ticket.ticket_number,
          tenantId: data.ticket.tenant_id,
          firmName: data.ticket.core_tenants?.firm_name || 'Unknown',
          subject: data.ticket.subject,
          status: data.ticket.status || data.ticket.ticket_status,
          priority: data.ticket.priority,
          assignedTo: data.ticket.assigned_to,
          assignedToName: data.ticket.assigned_to_user?.name,
          channel: data.ticket.channel || 'email',
          messages: (messagesData.messages || []).map((m: any) => ({
            id: m.message_id,
            messageText: m.message_text,
            messageType: m.message_type || 'reply',
            senderId: m.sender_id,
            senderEmail: m.sender_email,
            senderName: m.sender_name || 'Unknown',
            isInternal: m.is_internal || false,
            attachments: m.attachments || [],
            createdAt: m.created_at,
          })),
        })
        
        setConversation(conversationData)
        setTags(tagsData.tags || [])

        // Check for AI suggestion (latest customer message in open ticket)
        const latestCustomerMessage = (messagesData.messages || []).find((m: any) => !m.is_internal)
        if (latestCustomerMessage && (data.ticket.status === 'open' || data.ticket.ticket_status === 'open')) {
          // Check AI suggestion asynchronously
          setTimeout(() => {
            checkAISuggestion(latestCustomerMessage.message_text)
          }, 500)
        }
      } catch (error: any) {
        console.error('Error fetching conversation:', error)
      } finally {
        setLoading(false)
      }
    }

    if (conversationId) {
      fetchConversation()
    }
  }, [conversationId])

  // Collision detection - track active users
  useEffect(() => {
    if (!conversationId) return

    let interval: NodeJS.Timeout | null = null
    let typingInterval: NodeJS.Timeout | null = null

    // Register as viewing
    async function registerViewing() {
      try {
        const response = await fetch(`/api/v1/support/tickets/${conversationId}/collision`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ activity_type: 'viewing' }),
        })
        if (response.ok) {
          const data = await response.json()
          setActiveUsers(data.active_users || [])
        }
      } catch (error) {
        console.error('Error tracking collision:', error)
      }
    }

    registerViewing()

    // Poll for active users every 10 seconds
    interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/v1/support/tickets/${conversationId}/collision`)
        if (response.ok) {
          const data = await response.json()
          setActiveUsers(data.active_users || [])
        }
      } catch (error) {
        console.error('Error fetching collisions:', error)
      }
    }, 10000)

    // Update activity when typing
    typingInterval = setInterval(() => {
      if (replyText.trim()) {
        fetch(`/api/v1/support/tickets/${conversationId}/collision`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ activity_type: 'typing' }),
        }).catch(console.error)
      }
    }, 5000)

    return () => {
      if (interval) clearInterval(interval)
      if (typingInterval) clearInterval(typingInterval)
      // Clean up on unmount
      fetch(`/api/v1/support/tickets/${conversationId}/collision`, { method: 'DELETE' }).catch(console.error)
    }
  }, [conversationId, replyText])

  // Handle tag
  async function handleTag(tagId: string) {
    try {
      const response = await fetch(`/api/v1/support/tickets/${conversationId}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag_id: tagId }),
      })
      if (!response.ok) throw new Error('Failed to tag')
      const data = await response.json()
      setTags(data.tags || [])
    } catch (error: any) {
      console.error('Error tagging:', error)
    }
  }

  // Handle untag
  async function handleUntag(tagId: string) {
    try {
      const response = await fetch(`/api/v1/support/tickets/${conversationId}/tags?tag_id=${tagId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Failed to untag')
      const data = await response.json()
      setTags(data.tags || [])
    } catch (error: any) {
      console.error('Error untagging:', error)
    }
  }

  // Send reply
  async function handleSendReply() {
    if (!replyText.trim() || !conversation) return

    try {
      setReplying(true)
      const response = await fetch(`/api/v1/support/tickets/${conversationId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: replyText,
          is_internal: isInternalNote,
          channel: conversation.channel,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to send reply')
      }

      const data = await response.json()
      
      // Add new message to conversation
      setConversation(prev => prev ? {
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: data.message_id,
            messageText: replyText,
            messageType: isInternalNote ? 'note' : 'reply',
            senderName: 'You',
            isInternal: isInternalNote,
            createdAt: new Date().toISOString(),
          },
        ],
      } : null)

      setReplyText('')
      setIsInternalNote(false)
    } catch (error: any) {
      console.error('Error sending reply:', error)
      alert('Failed to send reply: ' + error.message)
    } finally {
      setReplying(false)
    }
  }

  // Assign conversation
  async function handleAssign(userId: string) {
    try {
      setAssigning(true)
      const response = await fetch(`/api/v1/support/tickets/${conversationId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigned_to: userId }),
      })

      if (!response.ok) throw new Error('Failed to assign')

      const data = await response.json()
      setConversation(prev => prev ? {
        ...prev,
        assignedTo: data.assigned_to,
        assignedToName: data.assigned_to_name,
      } : null)
    } catch (error: any) {
      console.error('Error assigning:', error)
      alert('Failed to assign: ' + error.message)
    } finally {
      setAssigning(false)
    }
  }

  // Update status
  async function handleStatusChange(status: string) {
    try {
      const response = await fetch(`/api/v1/support/tickets/${conversationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) throw new Error('Failed to update status')

      setConversation(prev => prev ? { ...prev, status: status as any } : null)
    } catch (error: any) {
      console.error('Error updating status:', error)
      alert('Failed to update status: ' + error.message)
    }
  }

  // Check AI suggestion
  async function checkAISuggestion(queryText: string) {
    if (!queryText || analyzing) return

    try {
      setAnalyzing(true)
      const response = await fetch('/api/v1/support/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticket_id: conversationId,
          query_text: queryText,
          module_name: 'support',
        }),
      })

      if (!response.ok) throw new Error('Failed to analyze')

      const data = await response.json()
      
      if (data.llm_response && data.llm_response.response_type === 'suggested') {
        setAiSuggestion({
          text: data.llm_response.final_response_text,
          confidence: data.llm_response.final_confidence_score,
          retrievedArticles: data.llm_response.retrieved_context?.articles || [],
        })
      } else if (data.should_auto_respond && data.llm_response) {
        // Auto-respond if confidence is high
        setReplyText(data.llm_response.final_response_text)
        setAiSuggestion(null)
      } else {
        setAiSuggestion(null)
      }
    } catch (error: any) {
      console.error('Error checking AI suggestion:', error)
    } finally {
      setAnalyzing(false)
    }
  }

  // Handle AI suggestion use
  function handleUseAISuggestion(text: string) {
    setReplyText(text)
    setAiSuggestion(null)
  }

  // Handle escalation
  async function handleEscalate() {
    if (!conversation) return

    const escalateTo = prompt('Escalate to (user email or team name):')
    if (!escalateTo) return

    try {
      setEscalating(true)
      const response = await fetch(`/api/v1/support/tickets/${conversationId}/escalate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          escalate_to_team: escalateTo.includes('@') ? null : escalateTo,
          escalation_reason: 'Manual escalation by support agent',
        }),
      })

      if (!response.ok) throw new Error('Failed to escalate')

      alert('Ticket escalated successfully')
      // Refresh conversation
      window.location.reload()
    } catch (error: any) {
      console.error('Error escalating:', error)
      alert('Failed to escalate: ' + error.message)
    } finally {
      setEscalating(false)
    }
  }

  // Handle participant added
  async function handleParticipantAdded() {
    const participantsResponse = await fetch(`/api/v1/support/tickets/${conversationId}/participants`)
    const participantsData = participantsResponse.ok ? await participantsResponse.json() : { participants: [] }
    setParticipants((participantsData.participants || []).map((p: any) => p.user_id || p.system_admin_users?.admin_id))
  }

  // Handle template selection
  function handleTemplateSelect(template: any) {
    setReplyText(template.template_body)
    if (template.template_subject && !isInternalNote) {
      // Could set subject if we had a subject field
    }
  }

  // Keyboard shortcuts
  const shortcuts = createInboxShortcuts({
    onReply: () => {
      replyTextareaRef.current?.focus()
    },
    onAssign: () => {
      // Trigger assign modal/select
      const assignButton = document.querySelector('[data-action="assign"]') as HTMLElement
      assignButton?.click()
    },
    onEscalate: () => {
      handleEscalate()
    },
    onClose: () => {
      setShowShortcuts(false)
      router.back()
    },
  })

  // Add template shortcut (Ctrl+T)
  shortcuts.push({
    key: 't',
    ctrl: true,
    action: () => setShowTemplates(true),
    description: 'Show email templates',
  })

  // Add help shortcut (Shift + ?)
  shortcuts.push({
    key: '?',
    shift: true,
    action: () => setShowShortcuts(true),
    description: 'Show keyboard shortcuts',
  })

  useKeyboardShortcuts({ enabled: true, shortcuts })

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Loading conversation...</p>
      </div>
    )
  }

  if (!conversation) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
        <p className="text-sm text-tv-text-secondary">Conversation not found</p>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-8rem)]">
        {/* Sidebar - Customer Profile */}
        <div className="w-80 border-r border-tv-border bg-tv-bg-secondary p-4 overflow-y-auto">
          <CustomerProfile
            tenantId={conversation.tenantId}
            customerEmail={conversation.messages.find(m => !m.isInternal)?.senderEmail}
          />
        </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-tv-border bg-tv-bg-secondary p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Link
                href="/customer-support/inbox"
                className="text-xs text-tv-text-secondary hover:text-tv-text-primary"
              >
                ← Back to Inbox
              </Link>
              <button
                onClick={() => setShowShortcuts(true)}
                className="text-xs text-tv-text-secondary hover:text-tv-text-primary"
                title="Keyboard shortcuts (Shift + ?)"
              >
                ⌨️
              </button>
            </div>
            <h1 className="text-lg font-semibold text-tv-text-primary">{conversation.subject}</h1>
            <div className="mt-2 flex items-center gap-3 text-xs text-tv-text-secondary">
              <span>{conversation.firmName}</span>
              <span>•</span>
              <span>{conversation.ticketNumber}</span>
              <span>•</span>
              <span className="capitalize">{conversation.channel}</span>
              <span>•</span>
              <SLAIndicator
                ticketId={conversation.id}
                priority={conversation.priority}
                status={conversation.status}
              />
            </div>
            {/* Participants */}
            {participants.length > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-tv-text-secondary">Participants:</span>
                <div className="flex items-center gap-1">
                  {participants.map((pId) => (
                    <div
                      key={pId}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-tv-accent-primary/20 text-[10px] font-semibold text-tv-accent-primary"
                    >
                      {pId.charAt(0).toUpperCase()}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Status */}
            <select
              value={conversation.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="rounded-md border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <AddParticipant
                ticketId={conversation.id}
                currentParticipants={participants}
                onParticipantAdded={handleParticipantAdded}
              />
              <QuickAssign
                ticketId={conversation.id}
                currentAssignee={conversation.assignedTo}
                onAssign={handleAssign}
                onUnassign={() => handleAssign('')}
              />
              <QuickTag
                ticketId={conversation.id}
                currentTags={tags}
                onTag={handleTag}
                onUntag={handleUntag}
              />
              <button
                onClick={handleEscalate}
                disabled={escalating}
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50"
              >
                {escalating ? 'Escalating...' : 'Escalate'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto">
        <ConversationThread
          messages={conversation.messages}
          onReply={handleSendReply}
        />
        {/* Typing Indicator */}
        <TypingIndicator ticketId={conversation.id} />
      </div>

      {/* AI Suggestion */}
      {aiSuggestion && (
        <div className="border-t border-tv-border bg-tv-bg-secondary p-4">
          <AIResponseSuggestion
            ticketId={conversation.id}
            suggestion={aiSuggestion}
            onUse={handleUseAISuggestion}
            onDismiss={() => setAiSuggestion(null)}
          />
        </div>
      )}

      {/* Collision Indicator */}
      <CollisionIndicator activeUsers={activeUsers} />

      {/* Reply Box */}
      <div className="border-t border-tv-border bg-tv-bg-secondary p-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-tv-text-secondary">
              <input
                type="checkbox"
                checked={isInternalNote}
                onChange={(e) => setIsInternalNote(e.target.checked)}
                className="rounded border-tv-border"
              />
              Internal note
            </label>
            {analyzing && (
              <span className="text-xs text-tv-text-secondary">Analyzing with AI...</span>
            )}
          </div>
          <button
            onClick={() => setShowTemplates(true)}
            className="text-xs text-tv-accent-primary hover:underline"
            title="Insert template (Ctrl+T)"
          >
            📝 Templates
          </button>
        </div>
        <textarea
          ref={replyTextareaRef}
          value={replyText}
          onChange={(e) => {
            setReplyText(e.target.value)
            // Update collision to "typing"
            if (conversationId && e.target.value.trim()) {
              fetch(`/api/v1/support/tickets/${conversationId}/collision`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ activity_type: 'typing' }),
              }).catch(console.error)
            }
          }}
          placeholder={isInternalNote ? 'Add an internal note...' : 'Type your reply... (Press r to focus, Ctrl+T for templates)'}
          className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
          rows={4}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              handleSendReply()
            }
            if (e.key === 't' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              setShowTemplates(true)
            }
          }}
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-tv-text-secondary">
            Press Cmd/Ctrl + Enter to send
          </span>
          <button
            onClick={handleSendReply}
            disabled={replying || !replyText.trim()}
            className="rounded-lg bg-tv-accent-primary px-4 py-2 text-xs font-medium text-tv-text-primary hover:bg-tv-accent-primary/90 disabled:opacity-50"
          >
            {replying ? 'Sending...' : 'Send Reply'}
          </button>
        </div>
      </div>

      {/* Email Templates Modal */}
      {showTemplates && (
        <EmailTemplateSelector
          onSelect={handleTemplateSelect}
          onClose={() => setShowTemplates(false)}
          ticketData={{
            ticket_number: conversation?.ticketNumber,
            customer_name: conversation?.firmName,
            customer_email: conversation?.messages.find(m => !m.isInternal)?.senderEmail,
            agent_name: 'Support Agent', // TODO: Get from user context
          }}
        />
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={() => setShowShortcuts(false)}
        >
          <div
            className="rounded-lg border border-tv-border bg-tv-bg-primary p-6 max-w-md w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-tv-text-primary">Keyboard Shortcuts</h2>
              <button
                onClick={() => setShowShortcuts(false)}
                className="text-tv-text-secondary hover:text-tv-text-primary"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-tv-text-secondary">Reply to conversation</span>
                <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs font-mono text-tv-text-primary">
                  r
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-tv-text-secondary">Assign conversation</span>
                <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs font-mono text-tv-text-primary">
                  a
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-tv-text-secondary">Escalate conversation</span>
                <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs font-mono text-tv-text-primary">
                  e
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-tv-text-secondary">Send message</span>
                <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs font-mono text-tv-text-primary">
                  Cmd/Ctrl + Enter
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-tv-text-secondary">Show shortcuts</span>
                <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs font-mono text-tv-text-primary">
                  Shift + ?
                </kbd>
              </div>
            </div>
            <p className="mt-4 text-xs text-tv-text-secondary">
              Press <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-1 py-0.5 text-[10px] font-mono">Esc</kbd> to close
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ConversationDetailPage() {
  // Allowed roles for shared inbox access
  const allowedRoles = ['admin', 'super_admin', 'sales', 'customer_success', 'support', 'finance', 'marketing', 'management']
  
  return (
    <AuthGuard requiredRole={allowedRoles}>
      <ConversationDetailContent />
    </AuthGuard>
  )
}

