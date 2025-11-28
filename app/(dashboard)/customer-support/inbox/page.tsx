'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRealtimeConversations } from '@/hooks/useRealtimeConversations'
import QuickAssign from '@/components/support/QuickAssign'
import QuickTag from '@/components/support/QuickTag'
import SLAIndicator from '@/components/support/SLAIndicator'
import AuthGuard from '@/components/auth/AuthGuard'
import { useKeyboardShortcuts, createInboxShortcuts } from '@/hooks/useKeyboardShortcuts'
import AdvancedSearch, { SearchFilters } from '@/components/support/AdvancedSearch'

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

function SharedInboxContent() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [selectedIndex, setSelectedIndex] = useState<number>(-1)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false)
  const [activeFilters, setActiveFilters] = useState<SearchFilters>({})
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Handle assignment
  async function handleAssign(ticketId: string, userId: string) {
    try {
      const response = await fetch(`/api/v1/support/tickets/${ticketId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigned_to: userId }),
      })
      if (!response.ok) throw new Error('Failed to assign')
      
      // Update local state
      setConversations((prev) =>
        prev.map((c) => (c.id === ticketId ? { ...c, assignedTo: userId } : c))
      )
    } catch (error: any) {
      console.error('Error assigning:', error)
    }
  }

  // Handle unassign
  async function handleUnassign(ticketId: string) {
    try {
      const response = await fetch(`/api/v1/support/tickets/${ticketId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigned_to: null }),
      })
      if (!response.ok) throw new Error('Failed to unassign')
      
      // Update local state
      setConversations((prev) =>
        prev.map((c) => (c.id === ticketId ? { ...c, assignedTo: undefined } : c))
      )
    } catch (error: any) {
      console.error('Error unassigning:', error)
    }
  }

  // Handle tag
  async function handleTag(ticketId: string, tagId: string) {
    try {
      const response = await fetch(`/api/v1/support/tickets/${ticketId}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag_id: tagId }),
      })
      if (!response.ok) throw new Error('Failed to tag')
      
      const data = await response.json()
      // Update local state
      setConversations((prev) =>
        prev.map((c) => (c.id === ticketId ? { ...c, tags: data.tags } : c))
      )
    } catch (error: any) {
      console.error('Error tagging:', error)
    }
  }

  // Handle untag
  async function handleUntag(ticketId: string, tagId: string) {
    try {
      const response = await fetch(`/api/v1/support/tickets/${ticketId}/tags?tag_id=${tagId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Failed to untag')
      
      const data = await response.json()
      // Update local state
      setConversations((prev) =>
        prev.map((c) => (c.id === ticketId ? { ...c, tags: data.tags } : c))
      )
    } catch (error: any) {
      console.error('Error untagging:', error)
    }
  }

  // Use real-time hook for polling updates
  const { conversations: realtimeConversations, loading: realtimeLoading, refresh } = useRealtimeConversations({
    filter,
    pollInterval: 5000, // Poll every 5 seconds
    enabled: !searchQuery, // Disable polling when searching
  })

  useEffect(() => {
    if (!searchQuery) {
      setConversations(realtimeConversations)
      setLoading(realtimeLoading)
    }
  }, [realtimeConversations, realtimeLoading, searchQuery])

  // Handle search
  async function handleSearch(query: string) {
    if (!query.trim()) {
      setSearchQuery('')
      setSearching(false)
      return
    }

    try {
      setSearching(true)
      const response = await fetch(`/api/v1/support/search?q=${encodeURIComponent(query)}`)
      if (!response.ok) throw new Error('Search failed')
      const data = await response.json()

      // Transform search results to conversation format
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
        unreadCount: 0,
        channel: t.channel || 'email',
        tags: (t.tags as string[]) || [],
      }))

      setConversations(transformed)
      setSearchQuery(query)
    } catch (error: any) {
      console.error('Error searching:', error)
    } finally {
      setSearching(false)
    }
  }

  // Handle advanced search
  async function handleAdvancedSearch(filters: SearchFilters) {
    try {
      setSearching(true)
      
      // Build query string
      const params = new URLSearchParams()
      if (filters.query) params.append('q', filters.query)
      if (filters.status) params.append('status', filters.status)
      if (filters.priority) params.append('priority', filters.priority)
      if (filters.channel) params.append('channel', filters.channel)
      if (filters.category) params.append('category', filters.category)
      if (filters.assignedTo) params.append('assigned_to', filters.assignedTo)
      if (filters.dateFrom) params.append('date_from', filters.dateFrom)
      if (filters.dateTo) params.append('date_to', filters.dateTo)
      if (filters.tenantId) params.append('tenant_id', filters.tenantId)

      const response = await fetch(`/api/v1/support/search?${params.toString()}`)
      if (!response.ok) throw new Error('Advanced search failed')
      const data = await response.json()

      // Transform search results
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
        unreadCount: 0,
        channel: t.channel || 'email',
        tags: (t.tags as string[]) || [],
      }))

      setConversations(transformed)
      setActiveFilters(filters)
      setSearchQuery(filters.query || '')
    } catch (error: any) {
      console.error('Error in advanced search:', error)
    } finally {
      setSearching(false)
    }
  }

  // Real-time updates
  const { conversations: realtimeConversations } = useRealtimeConversations(conversations, 30000)
  
  // Update conversations when real-time updates arrive
  useEffect(() => {
    if (realtimeConversations.length > 0) {
      setConversations(realtimeConversations)
    }
  }, [realtimeConversations])

  // Update selected index when conversation changes
  useEffect(() => {
    if (selectedConversation) {
      const index = conversations.findIndex((c) => c.id === selectedConversation)
      setSelectedIndex(index >= 0 ? index : -1)
    }
  }, [selectedConversation, conversations])

  // Keyboard shortcuts
  const shortcuts = createInboxShortcuts({
    onNext: () => {
      if (conversations.length === 0) return
      const nextIndex = selectedIndex < conversations.length - 1 ? selectedIndex + 1 : 0
      setSelectedIndex(nextIndex)
      setSelectedConversation(conversations[nextIndex].id)
    },
    onPrevious: () => {
      if (conversations.length === 0) return
      const prevIndex = selectedIndex > 0 ? selectedIndex - 1 : conversations.length - 1
      setSelectedIndex(prevIndex)
      setSelectedConversation(conversations[prevIndex].id)
    },
    onSearch: () => {
      searchInputRef.current?.focus()
    },
    onClose: () => {
      setShowShortcuts(false)
    },
  })

  // Add help shortcut (Shift + ?)
  shortcuts.push({
    key: '?',
    shift: true,
    action: () => setShowShortcuts(true),
    description: 'Show keyboard shortcuts',
  })

  useKeyboardShortcuts({ enabled: true, shortcuts })

  return (
    <AuthGuard requiredRole={['admin', 'sales', 'customer_success', 'support', 'finance', 'marketing', 'management']}>
      <div className="flex h-[calc(100vh-8rem)]">
      {/* Inbox List */}
      <div className="w-1/3 border-r border-tv-border bg-tv-bg-secondary">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-4 border-b border-tv-border">
            <div className="flex items-center justify-between mb-3">
              <h1 className="text-lg font-semibold text-tv-text-primary">Shared Inbox</h1>
              <div className="flex items-center gap-2">
                <Link
                  href="/customer-support/automation"
                  className="text-xs text-tv-text-secondary hover:text-tv-text-primary"
                  title="Automation Rules"
                >
                  ⚙️
                </Link>
                <button
                  onClick={() => setShowShortcuts(true)}
                  className="text-xs text-tv-text-secondary hover:text-tv-text-primary"
                  title="Keyboard shortcuts (Shift + ?)"
                >
                  ⌨️
                </button>
                <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-3 py-1.5 text-xs font-medium text-tv-text-primary shadow-md">
                  + New
                </button>
              </div>
            </div>
            {/* Search */}
            <div className="mb-3 space-y-2">
              <div className="flex gap-2">
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search conversations (Press / to focus)"
                  value={searchQuery}
                  onChange={(e) => {
                    const query = e.target.value
                    setSearchQuery(query)
                    if (query.trim()) {
                      handleSearch(query)
                    } else {
                      setSearching(false)
                    }
                  }}
                  className="flex-1 rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
                  className="rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                  title="Advanced search"
                >
                  🔍
                </button>
              </div>
              
              {/* Active Filters */}
              {Object.keys(activeFilters).length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {Object.entries(activeFilters).map(([key, value]) => {
                    if (!value || (Array.isArray(value) && value.length === 0)) return null
                    return (
                      <span
                        key={key}
                        className="inline-flex items-center gap-1 rounded-pill bg-tv-accent-primary/20 border border-tv-accent-primary/30 px-2 py-1 text-[10px] font-medium text-tv-accent-primary"
                      >
                        {key}: {Array.isArray(value) ? value.join(', ') : value}
                        <button
                          onClick={() => {
                            const newFilters = { ...activeFilters }
                            delete newFilters[key as keyof SearchFilters]
                            setActiveFilters(newFilters)
                            if (Object.keys(newFilters).length === 0) {
                              // Reset to default view
                              setSearchQuery('')
                              setSearching(false)
                            } else {
                              handleAdvancedSearch(newFilters)
                            }
                          }}
                          className="hover:text-tv-accent-secondary"
                        >
                          ×
                        </button>
                      </span>
                    )
                  })}
                </div>
              )}

              {/* Advanced Search Panel */}
              {showAdvancedSearch && (
                <div className="mt-2">
                  <AdvancedSearch
                    onSearch={handleAdvancedSearch}
                    onClose={() => setShowAdvancedSearch(false)}
                  />
                </div>
              )}
            </div>
            {/* Filters */}
            <div className="flex gap-2">
              {['all', 'open', 'in_progress', 'resolved'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f as any)}
                  className={`rounded-pill border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    filter === f
                      ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                      : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
                  }`}
                >
                  {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1).replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-sm text-tv-text-secondary">Loading...</div>
            ) : conversations.length === 0 ? (
              <div className="p-4 text-center text-sm text-tv-text-secondary">No conversations</div>
            ) : (
              conversations.map((conv, index) => (
                <button
                  key={conv.id}
                  onClick={() => {
                    setSelectedConversation(conv.id)
                    setSelectedIndex(index)
                  }}
                  className={`w-full text-left p-4 border-b border-tv-border transition-colors ${
                    selectedConversation === conv.id || selectedIndex === index
                      ? 'bg-tv-accent-primary/10 border-l-2 border-l-tv-accent-primary'
                      : 'bg-tv-bg-primary hover:bg-tv-bg-secondary'
                  }`}
                >
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-tv-text-primary truncate">{conv.firmName}</p>
                      <p className="text-xs text-tv-text-secondary truncate">{conv.subject}</p>
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="ml-2 rounded-full bg-tv-accent-primary px-1.5 py-0.5 text-[10px] font-semibold text-tv-text-primary">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-tv-text-secondary line-clamp-2 mb-2">{conv.lastMessage}</p>
                  
                  {/* Tags */}
                  {conv.tags && conv.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {conv.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex rounded-pill px-1.5 py-[2px] text-[9px] font-medium bg-tv-bg-secondary text-tv-text-secondary"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-tv-text-secondary">
                        {new Date(conv.lastMessageAt).toLocaleDateString()}
                      </span>
                      <SLAIndicator
                        ticketId={conv.id}
                        priority={conv.priority}
                        status={conv.status}
                        compact
                      />
                    </div>
                    <span
                      className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${
                        conv.status === 'open'
                          ? 'bg-blue-500/10 text-blue-300'
                          : conv.status === 'in_progress'
                          ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                          : 'bg-emerald-500/10 text-emerald-300'
                      }`}
                    >
                      {conv.status === 'in_progress' ? 'In Progress' : conv.status}
                    </span>
                  </div>
                  
                  {/* Quick Actions */}
                  <div className="flex items-center gap-1 mt-2">
                    <QuickAssign
                      ticketId={conv.id}
                      currentAssignee={conv.assignedTo}
                      onAssign={(userId) => handleAssign(conv.id, userId)}
                      onUnassign={() => handleUnassign(conv.id)}
                    />
                    <QuickTag
                      ticketId={conv.id}
                      currentTags={conv.tags}
                      onTag={(tagId) => handleTag(conv.id, tagId)}
                      onUntag={(tagId) => handleUntag(conv.id, tagId)}
                    />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Conversation Detail */}
      <div className="flex-1 bg-tv-bg-primary">
        {selectedConversation ? (
          <iframe
            src={`/customer-support/inbox/${selectedConversation}`}
            className="w-full h-full border-0"
            title="Conversation Detail"
          />
        ) : (
          <div className="h-full flex items-center justify-center">
            <p className="text-sm text-tv-text-secondary">Select a conversation to view</p>
          </div>
        )}
      </div>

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
                <span className="text-sm text-tv-text-secondary">Navigate next</span>
                <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs font-mono text-tv-text-primary">
                  j
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-tv-text-secondary">Navigate previous</span>
                <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs font-mono text-tv-text-primary">
                  k
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-tv-text-secondary">Focus search</span>
                <kbd className="rounded border border-tv-border bg-tv-bg-secondary px-2 py-1 text-xs font-mono text-tv-text-primary">
                  /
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
    </AuthGuard>
  )
}

