'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Communication {
  id: string
  tenantId: string
  firmName: string
  channel: 'email' | 'sms' | 'phone' | 'whatsapp' | 'in_app'
  direction: 'inbound' | 'outbound'
  subject?: string
  message?: string
  status: 'sent' | 'delivered' | 'read' | 'failed'
  sentAt: string
  deliveredAt?: string
  readAt?: string
  templateId?: string
}

const MOCK_COMMUNICATIONS: Communication[] = [
  {
    id: 'comm-1',
    tenantId: 'tenant-1',
    firmName: 'Metro Legal Services',
    channel: 'email',
    direction: 'outbound',
    subject: 'Welcome to TrueVow - Getting Started',
    status: 'read',
    sentAt: '2025-01-15T10:00:00Z',
    deliveredAt: '2025-01-15T10:01:00Z',
    readAt: '2025-01-15T14:30:00Z',
    templateId: 'welcome-email-v1',
  },
  {
    id: 'comm-2',
    tenantId: 'tenant-2',
    firmName: 'Coastal Law Firm',
    channel: 'sms',
    direction: 'outbound',
    message: 'Your invoice for January is ready. View at truevow.com/billing',
    status: 'delivered',
    sentAt: '2025-01-18T09:00:00Z',
    deliveredAt: '2025-01-18T09:00:05Z',
    templateId: 'invoice-sms-v1',
  },
  {
    id: 'comm-3',
    tenantId: 'tenant-3',
    firmName: 'Summit Injury Law',
    channel: 'email',
    direction: 'inbound',
    subject: 'Question about intake module',
    status: 'read',
    sentAt: '2025-01-19T11:00:00Z',
    readAt: '2025-01-19T11:15:00Z',
  },
]

export default function CommunicationsLogPage() {
  const [selectedChannel, setSelectedChannel] = useState<string>('all')
  const [selectedDirection, setSelectedDirection] = useState<string>('all')

  const filteredCommunications = MOCK_COMMUNICATIONS.filter((c) => {
    const channelMatch = selectedChannel === 'all' || c.channel === selectedChannel
    const directionMatch = selectedDirection === 'all' || c.direction === selectedDirection
    return channelMatch && directionMatch
  })

  const totalCommunications = MOCK_COMMUNICATIONS.length
  const sentCount = MOCK_COMMUNICATIONS.filter((c) => c.status === 'sent' || c.status === 'delivered' || c.status === 'read').length
  const failedCount = MOCK_COMMUNICATIONS.filter((c) => c.status === 'failed').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Communications Log</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            View all customer communications across email, SMS, phone, WhatsApp, and in-app messages.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + Send Message
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Communications</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalCommunications}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Sent/Delivered</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{sentCount}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Failed</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{failedCount}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="flex gap-2">
          <span className="text-xs font-medium text-tv-text-secondary">Channel:</span>
          {['all', 'email', 'sms', 'phone', 'whatsapp', 'in_app'].map((channel) => (
            <button
              key={channel}
              onClick={() => setSelectedChannel(channel)}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedChannel === channel
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {channel === 'all' ? 'All' : channel.charAt(0).toUpperCase() + channel.slice(1).replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <span className="text-xs font-medium text-tv-text-secondary">Direction:</span>
          {['all', 'inbound', 'outbound'].map((direction) => (
            <button
              key={direction}
              onClick={() => setSelectedDirection(direction)}
              className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedDirection === direction
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {direction === 'all' ? 'All' : direction.charAt(0).toUpperCase() + direction.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Communications Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Communications</h2>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Filter
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Export
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-tv-bg-primary/60">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Firm</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Channel</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Direction</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Subject/Message</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Sent</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Delivered</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Read</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCommunications.map((comm, idx) => {
                const statusColor =
                  comm.status === 'read'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : comm.status === 'delivered'
                    ? 'bg-blue-500/10 text-blue-300'
                    : comm.status === 'failed'
                    ? 'bg-red-500/10 text-red-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const channelIcon =
                  comm.channel === 'email'
                    ? '📧'
                    : comm.channel === 'sms'
                    ? '💬'
                    : comm.channel === 'phone'
                    ? '📞'
                    : comm.channel === 'whatsapp'
                    ? '💚'
                    : '💬'
                return (
                  <tr
                    key={comm.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{comm.firmName}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <span>{channelIcon}</span>
                        <span className="text-tv-text-secondary capitalize">{comm.channel.replace('_', ' ')}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${
                          comm.direction === 'inbound'
                            ? 'bg-blue-500/10 text-blue-300'
                            : 'bg-purple-500/10 text-purple-300'
                        }`}
                      >
                        {comm.direction === 'inbound' ? 'Inbound' : 'Outbound'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {comm.subject || comm.message || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {comm.status.charAt(0).toUpperCase() + comm.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(comm.sentAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {comm.deliveredAt ? new Date(comm.deliveredAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {comm.readAt ? new Date(comm.readAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        View
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

