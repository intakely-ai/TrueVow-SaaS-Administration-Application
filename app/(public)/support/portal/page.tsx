'use client'

import { useState, useEffect } from 'react'
import { Search, Ticket, Clock, CheckCircle, XCircle, MessageSquare, FileText } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Ticket {
  ticket_id: string
  ticket_number: string
  subject: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  created_at: string
  updated_at: string
  last_message_at?: string
  messages_count?: number
}

export default function CustomerSupportPortal() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [ticketNumber, setTicketNumber] = useState('')
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [email, setEmail] = useState('')
  const [authenticated, setAuthenticated] = useState(false)

  // Check if user is authenticated (via email verification)
  useEffect(() => {
    const storedEmail = localStorage.getItem('support_portal_email')
    if (storedEmail) {
      setEmail(storedEmail)
      setAuthenticated(true)
      fetchTickets(storedEmail)
    }
  }, [])

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email) return

    // Verify email (in production, send verification code)
    // For now, just store and authenticate
    localStorage.setItem('support_portal_email', email)
    setAuthenticated(true)
    await fetchTickets(email)
  }

  async function fetchTickets(email: string) {
    setLoading(true)
    try {
      const response = await fetch(`/api/v1/support/portal/tickets?email=${encodeURIComponent(email)}`)
      if (!response.ok) throw new Error('Failed to fetch tickets')
      const data = await response.json()
      setTickets(data.tickets || [])
    } catch (error) {
      console.error('Error fetching tickets:', error)
      setTickets([])
    } finally {
      setLoading(false)
    }
  }

  async function handleTicketNumberSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!ticketNumber) return

    try {
      const response = await fetch(`/api/v1/support/portal/tickets/${ticketNumber}`)
      if (!response.ok) {
        alert('Ticket not found. Please check your ticket number.')
        return
      }
      const data = await response.json()
      setSelectedTicket(data.ticket)
      await fetchTicketMessages(ticketNumber)
    } catch (error) {
      console.error('Error fetching ticket:', error)
      alert('Failed to load ticket. Please try again.')
    }
  }

  async function fetchTicketMessages(ticketId: string) {
    try {
      const response = await fetch(`/api/v1/support/portal/tickets/${ticketId}/messages`)
      if (!response.ok) throw new Error('Failed to fetch messages')
      const data = await response.json()
      setMessages(data.messages || [])
    } catch (error) {
      console.error('Error fetching messages:', error)
      setMessages([])
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'resolved':
      case 'closed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'open':
      case 'in_progress':
        return <Clock className="h-4 w-4 text-blue-500" />
      default:
        return <XCircle className="h-4 w-4 text-gray-500" />
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'resolved':
      case 'closed':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'in_progress':
        return 'text-blue-600 bg-blue-50 border-blue-200'
      case 'open':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-tv-bg-primary to-tv-bg-secondary flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-white border-tv-border shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl text-center text-tv-text-primary">Support Portal</CardTitle>
            <p className="text-sm text-center text-tv-text-secondary mt-2">
              Enter your email to view your support tickets
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-tv-text-primary mb-2">
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  className="w-full bg-tv-bg-primary border-tv-border text-tv-text-primary"
                />
              </div>
              <Button type="submit" className="w-full bg-tv-accent-primary hover:bg-tv-accent-primary/90">
                Continue
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-tv-bg-primary">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-tv-text-primary mb-2">Support Portal</h1>
          <p className="text-tv-text-secondary">View and track your support tickets</p>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-sm text-tv-text-secondary">Logged in as: {email}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                localStorage.removeItem('support_portal_email')
                setAuthenticated(false)
                setEmail('')
                setTickets([])
                setSelectedTicket(null)
              }}
              className="text-xs"
            >
              Sign Out
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Sidebar - Ticket List */}
          <div className="lg:col-span-1 space-y-4">
            {/* Search by Ticket Number */}
            <Card className="bg-white border-tv-border">
              <CardHeader>
                <CardTitle className="text-lg">Search by Ticket Number</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleTicketNumberSearch} className="flex gap-2">
                  <Input
                    value={ticketNumber}
                    onChange={(e) => setTicketNumber(e.target.value)}
                    placeholder="TICKET-12345"
                    className="flex-1 bg-tv-bg-primary border-tv-border text-tv-text-primary"
                  />
                  <Button type="submit" size="sm" className="bg-tv-accent-primary hover:bg-tv-accent-primary/90">
                    <Search className="h-4 w-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* My Tickets */}
            <Card className="bg-white border-tv-border">
              <CardHeader>
                <CardTitle className="text-lg">My Tickets</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-sm text-tv-text-secondary">Loading tickets...</div>
                ) : tickets.length === 0 ? (
                  <div className="text-center py-8 text-sm text-tv-text-secondary">No tickets found</div>
                ) : (
                  <div className="space-y-2">
                    {tickets.map((ticket) => (
                      <button
                        key={ticket.ticket_id}
                        onClick={() => {
                          setSelectedTicket(ticket)
                          fetchTicketMessages(ticket.ticket_id)
                        }}
                        className={`w-full text-left p-3 rounded-lg border transition-colors ${
                          selectedTicket?.ticket_id === ticket.ticket_id
                            ? 'border-tv-accent-primary bg-tv-accent-primary/10'
                            : 'border-tv-border bg-tv-bg-primary hover:bg-tv-bg-secondary'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <Ticket className="h-4 w-4 text-tv-text-secondary" />
                            <span className="text-sm font-medium text-tv-text-primary">{ticket.ticket_number}</span>
                          </div>
                          {getStatusIcon(ticket.status)}
                        </div>
                        <p className="text-xs text-tv-text-secondary line-clamp-2 mb-2">{ticket.subject}</p>
                        <div className="flex items-center justify-between">
                          <span className={`text-xs px-2 py-1 rounded border ${getStatusColor(ticket.status)}`}>
                            {ticket.status.replace('_', ' ')}
                          </span>
                          <span className="text-xs text-tv-text-secondary">
                            {new Date(ticket.updated_at).toLocaleDateString()}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Side - Ticket Details */}
          <div className="lg:col-span-2">
            {selectedTicket ? (
              <Card className="bg-white border-tv-border">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-xl mb-2">{selectedTicket.subject}</CardTitle>
                      <div className="flex items-center gap-4 text-sm text-tv-text-secondary">
                        <span>Ticket #{selectedTicket.ticket_number}</span>
                        <span className={`px-2 py-1 rounded border ${getStatusColor(selectedTicket.status)}`}>
                          {selectedTicket.status.replace('_', ' ')}
                        </span>
                        <span>Created: {new Date(selectedTicket.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    {getStatusIcon(selectedTicket.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Messages */}
                  <div className="space-y-4 mb-6">
                    <h3 className="text-lg font-semibold text-tv-text-primary flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      Conversation
                    </h3>
                    {messages.length === 0 ? (
                      <div className="text-center py-8 text-sm text-tv-text-secondary">No messages yet</div>
                    ) : (
                      <div className="space-y-4">
                        {messages
                          .filter((m) => !m.is_internal) // Only show customer-visible messages
                          .map((message) => (
                            <div
                              key={message.message_id}
                              className={`p-4 rounded-lg border ${
                                message.sender_email === email
                                  ? 'bg-tv-accent-primary/10 border-tv-accent-primary/30 ml-8'
                                  : 'bg-tv-bg-secondary border-tv-border mr-8'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-tv-text-primary">
                                  {message.sender_email === email ? 'You' : 'Support Team'}
                                </span>
                                <span className="text-xs text-tv-text-secondary">
                                  {new Date(message.created_at).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-sm text-tv-text-primary whitespace-pre-wrap">{message.message_text}</p>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  {/* Ticket Info */}
                  <div className="border-t border-tv-border pt-4">
                    <h3 className="text-lg font-semibold text-tv-text-primary mb-4 flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Ticket Information
                    </h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-tv-text-secondary">Priority:</span>
                        <span className="ml-2 text-tv-text-primary capitalize">{selectedTicket.priority}</span>
                      </div>
                      <div>
                        <span className="text-tv-text-secondary">Last Updated:</span>
                        <span className="ml-2 text-tv-text-primary">
                          {new Date(selectedTicket.updated_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-white border-tv-border">
                <CardContent className="py-12 text-center">
                  <Ticket className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
                  <p className="text-tv-text-secondary">Select a ticket to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

