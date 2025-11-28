'use client'

import Link from 'next/link'

interface WhatsAppCampaign {
  id: string
  name: string
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused'
  message: string
  recipients: number
  sent: number
  delivered: number
  read: number
  failed: number
  deliveryRate: number
  readRate: number
  scheduledDate?: string
  sentDate?: string
}

const MOCK_WHATSAPP_CAMPAIGNS: WhatsAppCampaign[] = [
  {
    id: 'wa-1',
    name: 'Product Update Broadcast',
    status: 'sent',
    message: 'New features available! Check out our enhanced intake module.',
    recipients: 245,
    sent: 245,
    delivered: 238,
    read: 189,
    failed: 7,
    deliveryRate: 97.1,
    readRate: 77.1,
    sentDate: '2025-01-17',
  },
]

export default function WhatsAppMarketingPage() {
  const totalRecipients = MOCK_WHATSAPP_CAMPAIGNS.reduce((sum, c) => sum + c.recipients, 0)
  const totalSent = MOCK_WHATSAPP_CAMPAIGNS.reduce((sum, c) => sum + c.sent, 0)
  const totalDelivered = MOCK_WHATSAPP_CAMPAIGNS.reduce((sum, c) => sum + c.delivered, 0)
  const totalRead = MOCK_WHATSAPP_CAMPAIGNS.reduce((sum, c) => sum + c.read, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/marketing" className="text-xs text-tv-text-secondary hover:text-tv-text-primary">
              Marketing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">WhatsApp</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">WhatsApp Marketing</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage WhatsApp Business API campaigns and broadcast messages.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Last 30 days
          </button>
          <button className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md">
            + New Campaign
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Recipients</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalRecipients.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Messages Sent</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalSent.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Delivered</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalDelivered.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Read</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalRead.toLocaleString()}</p>
        </div>
      </div>

      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">WhatsApp Campaigns</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Campaign</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Message</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Recipients</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Sent</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Delivered</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Read</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Read Rate</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_WHATSAPP_CAMPAIGNS.map((campaign, idx) => {
                const statusColor =
                  campaign.status === 'sent'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : campaign.status === 'sending'
                    ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                    : campaign.status === 'scheduled'
                    ? 'bg-blue-500/10 text-blue-300'
                    : campaign.status === 'paused'
                    ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                return (
                  <tr
                    key={campaign.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{campaign.name}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      <span className="line-clamp-1 max-w-xs">{campaign.message}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {campaign.recipients.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {campaign.sent.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {campaign.delivered.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {campaign.read.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {campaign.readRate > 0 ? `${campaign.readRate.toFixed(1)}%` : '-'}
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

