'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface CustomerProfileProps {
  tenantId: string
  customerEmail?: string
  customerPhone?: string
}

interface CustomerData {
  tenant: {
    tenant_id: string
    firm_name: string
    primary_contact_email: string
    primary_contact_phone: string
  }
  tickets: Array<{
    ticket_id: string
    ticket_number: string
    subject: string
    status: string
    priority: string
    created_at: string
    last_message_at: string
  }>
  bookings: Array<{
    booking_id: string
    appointment_datetime: string
    status: string
    practice_area: string
  }>
  calls: Array<{
    call_sid: string
    duration_seconds: number
    created_at: string
    recording_url?: string
    transcription_text?: string
  }>
  totalTickets: number
  totalBookings: number
  totalCalls: number
  lastInteraction: string
}

export default function CustomerProfile({ tenantId, customerEmail, customerPhone }: CustomerProfileProps) {
  const [customerData, setCustomerData] = useState<CustomerData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchCustomerData() {
      if (!tenantId) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)
        
        // Fetch all data in parallel for better performance
        const [tenantResponse, ticketsResponse, bookingsResponse, callsResponse] = await Promise.allSettled([
          fetch(`/api/v1/tenants/${tenantId}`),
          fetch(`/api/v1/support/tickets?tenant_id=${tenantId}&limit=10`),
          fetch(`/api/v1/bookings?tenant_id=${tenantId}&limit=10`).catch(() => ({ ok: false })),
          fetch(`/api/v1/support/calls?tenant_id=${tenantId}&limit=10`).catch(() => ({ ok: false })),
        ])

        // Process tenant data
        let tenantData: any = {}
        if (tenantResponse.status === 'fulfilled' && tenantResponse.value.ok) {
          tenantData = await tenantResponse.value.json()
        } else {
          throw new Error('Failed to fetch tenant data')
        }

        // Process tickets
        let tickets: any[] = []
        let totalTickets = 0
        if (ticketsResponse.status === 'fulfilled' && ticketsResponse.value.ok) {
          const ticketsData = await ticketsResponse.value.json()
          tickets = ticketsData.tickets || []
          totalTickets = ticketsData.count || tickets.length
        }

        // Process bookings
        let bookings: any[] = []
        if (bookingsResponse.status === 'fulfilled' && 
            bookingsResponse.value.ok && 
            'json' in bookingsResponse.value) {
          const bookingsData = await bookingsResponse.value.json()
          bookings = bookingsData.bookings || []
        }

        // Process calls
        let calls: any[] = []
        if (callsResponse.status === 'fulfilled' && 
            callsResponse.value.ok && 
            'json' in callsResponse.value) {
          const callsData = await callsResponse.value.json()
          calls = callsData.calls || []
        }

        // Determine last interaction from all sources
        const lastTicket = tickets[0]?.last_message_at || tickets[0]?.created_at
        const lastBooking = bookings[0]?.appointment_datetime
        const lastCall = calls[0]?.created_at
        const lastInteraction = [lastTicket, lastBooking, lastCall]
          .filter(Boolean)
          .sort()
          .reverse()[0] || ''

        setCustomerData({
          tenant: tenantData.tenant || tenantData,
          tickets: tickets,
          bookings: bookings,
          calls: calls,
          totalTickets: totalTickets,
          totalBookings: bookings.length,
          totalCalls: calls.length,
          lastInteraction: lastInteraction,
        })
      } catch (error: any) {
        console.error('Error fetching customer data:', error)
        setError(error.message || 'Failed to load customer profile')
      } finally {
        setLoading(false)
      }
    }

    fetchCustomerData()
  }, [tenantId])

  if (loading) {
    return (
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-tv-bg-primary rounded w-3/4"></div>
          <div className="h-3 bg-tv-bg-primary rounded w-1/2"></div>
          <div className="grid grid-cols-3 gap-2">
            <div className="h-12 bg-tv-bg-primary rounded"></div>
            <div className="h-12 bg-tv-bg-primary rounded"></div>
            <div className="h-12 bg-tv-bg-primary rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !customerData) {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
        <p className="text-sm text-red-300">
          {error || 'Customer profile not found'}
        </p>
        {tenantId && (
          <button
            onClick={() => window.location.reload()}
            className="mt-2 text-xs text-red-300 hover:underline"
          >
            Retry
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 space-y-4">
      {/* Customer Header */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-tv-text-primary">Customer Profile</h3>
          <Link
            href={`/tenants/${tenantId}`}
            className="text-[10px] text-tv-accent-primary hover:underline"
          >
            View Details →
          </Link>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-tv-text-primary">{customerData.tenant.firm_name || 'Unknown Firm'}</p>
          {customerData.tenant.primary_contact_email && (
            <a
              href={`mailto:${customerData.tenant.primary_contact_email}`}
              className="text-xs text-tv-text-secondary hover:text-tv-accent-primary hover:underline block"
            >
              {customerData.tenant.primary_contact_email}
            </a>
          )}
          {customerData.tenant.primary_contact_phone && (
            <a
              href={`tel:${customerData.tenant.primary_contact_phone}`}
              className="text-xs text-tv-text-secondary hover:text-tv-accent-primary hover:underline block"
            >
              {customerData.tenant.primary_contact_phone}
            </a>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded border border-tv-border bg-tv-bg-primary p-2">
          <p className="text-xs text-tv-text-secondary">Tickets</p>
          <p className="text-lg font-semibold text-tv-text-primary">{customerData.totalTickets}</p>
        </div>
        <div className="rounded border border-tv-border bg-tv-bg-primary p-2">
          <p className="text-xs text-tv-text-secondary">Bookings</p>
          <p className="text-lg font-semibold text-tv-text-primary">{customerData.totalBookings}</p>
        </div>
        <div className="rounded border border-tv-border bg-tv-bg-primary p-2">
          <p className="text-xs text-tv-text-secondary">Calls</p>
          <p className="text-lg font-semibold text-tv-text-primary">{customerData.totalCalls}</p>
        </div>
      </div>

      {/* Recent Tickets */}
      {customerData.tickets.length > 0 ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-tv-text-primary">Recent Tickets</h4>
            <Link
              href={`/customer-support/inbox?tenant_id=${tenantId}`}
              className="text-[10px] text-tv-text-secondary hover:text-tv-accent-primary hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="space-y-2">
            {customerData.tickets.slice(0, 5).map((ticket) => (
              <Link
                key={ticket.ticket_id}
                href={`/customer-support/inbox/${ticket.ticket_id}`}
                className="block rounded border border-tv-border bg-tv-bg-primary p-2 hover:bg-tv-bg-secondary hover:border-tv-accent-primary/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-tv-text-primary truncate">{ticket.subject}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-[10px] text-tv-text-secondary">{ticket.ticket_number}</p>
                      {ticket.priority && (
                        <span
                          className={`rounded-pill px-1.5 py-[2px] text-[9px] font-semibold ${
                            ticket.priority === 'urgent'
                              ? 'bg-red-500/10 text-red-300'
                              : ticket.priority === 'high'
                              ? 'bg-orange-500/10 text-orange-300'
                              : 'bg-tv-bg-secondary text-tv-text-secondary'
                          }`}
                        >
                          {ticket.priority}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`flex-shrink-0 rounded-pill px-1.5 py-[2px] text-[9px] font-semibold ${
                      ticket.status === 'open'
                        ? 'bg-blue-500/10 text-blue-300'
                        : ticket.status === 'in_progress'
                        ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                        : 'bg-emerald-500/10 text-emerald-300'
                    }`}
                  >
                    {ticket.status.replace('_', ' ')}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded border border-tv-border bg-tv-bg-primary p-2">
          <p className="text-xs text-tv-text-secondary">No tickets yet</p>
        </div>
      )}

      {/* Recent Bookings */}
      {customerData.bookings.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-tv-text-primary mb-2">Recent Bookings</h4>
          <div className="space-y-2">
            {customerData.bookings.slice(0, 5).map((booking) => (
              <div
                key={booking.booking_id}
                className="rounded border border-tv-border bg-tv-bg-primary p-2"
              >
                <p className="text-xs font-medium text-tv-text-primary">
                  {new Date(booking.appointment_datetime).toLocaleDateString()}
                </p>
                <p className="text-[10px] text-tv-text-secondary capitalize">{booking.practice_area}</p>
                <span
                  className={`inline-block mt-1 rounded-pill px-1.5 py-[2px] text-[9px] font-semibold ${
                    booking.status === 'confirmed'
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'bg-tv-bg-secondary text-tv-text-secondary'
                  }`}
                >
                  {booking.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Call History */}
      {customerData.calls.length > 0 ? (
        <div>
          <h4 className="text-xs font-semibold text-tv-text-primary mb-2">Call History</h4>
          <div className="space-y-2">
            {customerData.calls.slice(0, 5).map((call) => (
              <div
                key={call.call_sid}
                className="rounded border border-tv-border bg-tv-bg-primary p-2 hover:bg-tv-bg-secondary transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-tv-text-primary">
                      {new Date(call.created_at).toLocaleString()}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-[10px] text-tv-text-secondary">
                        {Math.floor(call.duration_seconds / 60)}m {call.duration_seconds % 60}s
                      </p>
                      {call.status && (
                        <span
                          className={`rounded-pill px-1.5 py-[2px] text-[9px] font-semibold ${
                            call.status === 'completed'
                              ? 'bg-emerald-500/10 text-emerald-300'
                              : 'bg-tv-bg-secondary text-tv-text-secondary'
                          }`}
                        >
                          {call.status}
                        </span>
                      )}
                    </div>
                  </div>
                  {call.recording_url && (
                    <a
                      href={call.recording_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-shrink-0 text-[10px] text-tv-accent-primary hover:text-tv-accent-secondary transition-colors"
                      title="Play recording"
                    >
                      🎧
                    </a>
                  )}
                </div>
                {call.transcription_text && (
                  <p className="text-[10px] text-tv-text-secondary mt-2 line-clamp-2 italic">
                    "{call.transcription_text}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded border border-tv-border bg-tv-bg-primary p-2">
          <p className="text-xs text-tv-text-secondary">No call history</p>
        </div>
      )}

      {/* Last Interaction & Quick Actions */}
      <div className="pt-2 border-t border-tv-border space-y-2">
        {customerData.lastInteraction && (
          <p className="text-[10px] text-tv-text-secondary">
            Last interaction: {new Date(customerData.lastInteraction).toLocaleString()}
          </p>
        )}
        <div className="flex gap-2">
          <a
            href={`mailto:${customerData.tenant.primary_contact_email || customerEmail}`}
            className="flex-1 rounded border border-tv-border bg-tv-bg-primary px-2 py-1.5 text-[10px] font-medium text-tv-text-primary hover:bg-tv-bg-secondary text-center transition-colors"
          >
            📧 Email
          </a>
          {customerData.tenant.primary_contact_phone && (
            <a
              href={`tel:${customerData.tenant.primary_contact_phone}`}
              className="flex-1 rounded border border-tv-border bg-tv-bg-primary px-2 py-1.5 text-[10px] font-medium text-tv-text-primary hover:bg-tv-bg-secondary text-center transition-colors"
            >
              📞 Call
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

