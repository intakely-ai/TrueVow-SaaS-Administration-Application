'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MessageSquare, Clock, CheckCircle, XCircle, AlertCircle, Plus } from 'lucide-react'
import Link from 'next/link'

interface Ticket {
  ticket_id: string
  ticket_number: string
  subject: string
  status: string
  priority: string
  channel: string
  created_at: string
  updated_at: string
  resolved_at?: string
  assigned_to_user?: {
    first_name: string
    last_name: string
    email: string
  }
}

export default function CustomerPortalTicketsPage() {
  const router = useRouter()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const sessionToken = localStorage.getItem('customer_portal_session')
    const expiresAt = localStorage.getItem('customer_portal_expires_at')

    if (!sessionToken) {
      router.push('/customer-portal/access')
      return
    }

    if (expiresAt && new Date(expiresAt) < new Date()) {
      localStorage.removeItem('customer_portal_session')
      localStorage.removeItem('customer_portal_expires_at')
      router.push('/customer-portal/access')
      return
    }

    fetchTickets()
  }, [router])

  async function fetchTickets() {
    try {
      setLoading(true)
      const sessionToken = localStorage.getItem('customer_portal_session')

      const response = await fetch('/api/v1/customer-portal/tickets', {
        headers: {
          'Authorization': `Bearer ${sessionToken}`,
        },
      })

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('customer_portal_session')
          localStorage.removeItem('customer_portal_expires_at')
          router.push('/customer-portal/access')
          return
        }
        throw new Error('Failed to fetch tickets')
      }

      const data = await response.json()
      setTickets(data.tickets || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load tickets')
    } finally {
      setLoading(false)
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'resolved':
      case 'closed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'in_progress':
        return <Clock className="h-4 w-4 text-blue-500" />
      case 'open':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      default:
        return <MessageSquare className="h-4 w-4 text-gray-500" />
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'resolved':
      case 'closed':
        return 'bg-green-500/10 text-green-500 border-green-500/30'
      case 'in_progress':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/30'
      case 'open':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30'
      default:
        return 'bg-gray-500/10 text-gray-500 border-gray-500/30'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-tv-bg-primary p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <p className="text-sm text-tv-text-secondary">Loading your tickets...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-tv-bg-primary p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-tv-text-primary mb-2">My Support Tickets</h1>
          <p className="text-sm text-tv-text-secondary">View and manage your support requests</p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
            {error}
          </div>
        )}

        {tickets.length === 0 ? (
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-12 text-center">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-tv-text-secondary" />
            <p className="text-tv-text-secondary mb-2">No tickets found</p>
            <p className="text-xs text-tv-text-secondary">Your support tickets will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => (
              <Link
                key={ticket.ticket_id}
                href={`/customer-portal/tickets/${ticket.ticket_id}`}
                className="block rounded-lg border border-tv-border bg-tv-bg-secondary p-4 hover:border-tv-accent-primary/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-tv-text-primary">
                        #{ticket.ticket_number}
                      </span>
                      <span className={`rounded-pill border px-2 py-1 text-[10px] font-medium ${getStatusColor(ticket.status)}`}>
                        {getStatusIcon(ticket.status)}
                        <span className="ml-1 capitalize">{ticket.status.replace('_', ' ')}</span>
                      </span>
                    </div>
                    <h3 className="text-base font-medium text-tv-text-primary mb-1">{ticket.subject}</h3>
                    {ticket.assigned_to_user && (
                      <p className="text-xs text-tv-text-secondary">
                        Assigned to: {ticket.assigned_to_user.first_name} {ticket.assigned_to_user.last_name}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-tv-text-secondary mt-3">
                  <span>Created: {new Date(ticket.created_at).toLocaleDateString()}</span>
                  {ticket.resolved_at && (
                    <span>Resolved: {new Date(ticket.resolved_at).toLocaleDateString()}</span>
                  )}
                  <span className="capitalize">Priority: {ticket.priority}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

