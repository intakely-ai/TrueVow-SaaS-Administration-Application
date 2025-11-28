'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils/formatters'
import Link from 'next/link'

interface EmailCampaign {
  campaign_id: string
  campaign_name: string
  subject: string
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused' | 'cancelled'
  recipient_count: number
  sent_count: number
  opened_count: number
  clicked_count: number
  bounced_count: number
  scheduled_at?: string
  sent_at?: string
  created_at: string
}

export default function EmailCampaignsPage() {
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('')

  useEffect(() => {
    fetchCampaigns()
  }, [filterStatus])

  async function fetchCampaigns() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filterStatus) params.set('status', filterStatus)

      const response = await fetch(`/api/v1/marketing/email-campaigns?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch campaigns')
      const data = await response.json()
      setCampaigns(data.campaigns || [])
    } catch (error: any) {
      console.error('Error fetching campaigns:', error)
    } finally {
      setLoading(false)
    }
  }

  const stats = {
    total: campaigns.length,
    sent: campaigns.filter((c) => c.status === 'sent').length,
    scheduled: campaigns.filter((c) => c.status === 'scheduled').length,
    draft: campaigns.filter((c) => c.status === 'draft').length,
    totalRecipients: campaigns.reduce((sum, c) => sum + c.recipient_count, 0),
    totalOpens: campaigns.reduce((sum, c) => sum + c.opened_count, 0),
    totalClicks: campaigns.reduce((sum, c) => sum + c.clicked_count, 0),
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Email Campaigns</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Create, manage, and track email marketing campaigns.
          </p>
        </div>
        <Link
          href="/marketing/emails/new"
          className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
        >
          + New Campaign
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Campaigns</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{stats.total}</p>
          <p className="mt-1 text-[11px] text-tv-text-secondary">
            {stats.sent} sent, {stats.scheduled} scheduled
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Recipients</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {stats.totalRecipients.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Open Rate</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {stats.totalRecipients > 0
              ? ((stats.totalOpens / stats.totalRecipients) * 100).toFixed(1)
              : 0}
            %
          </p>
          <p className="mt-1 text-[11px] text-tv-text-secondary">
            {stats.totalOpens.toLocaleString()} opens
          </p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Click Rate</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {stats.totalRecipients > 0
              ? ((stats.totalClicks / stats.totalRecipients) * 100).toFixed(1)
              : 0}
            %
          </p>
          <p className="mt-1 text-[11px] text-tv-text-secondary">
            {stats.totalClicks.toLocaleString()} clicks
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilterStatus('')}
          className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors ${
            filterStatus === ''
              ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All
        </button>
        {['draft', 'scheduled', 'sending', 'sent', 'paused'].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`rounded-pill px-3 py-1.5 text-xs font-medium transition-colors capitalize ${
              filterStatus === status
                ? 'bg-tv-accent-primary/15 text-tv-accent-primary'
                : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Campaigns List */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <p className="text-sm text-tv-text-secondary">Loading campaigns...</p>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-tv-text-secondary">No campaigns found</p>
            <Link
              href="/marketing/emails/new"
              className="mt-4 inline-block rounded-pill bg-tv-accent-primary/15 px-4 py-2 text-xs font-medium text-tv-accent-primary"
            >
              Create your first campaign
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-tv-bg-primary border-b border-tv-border">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Campaign</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Recipients</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Opens</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Clicks</th>
                  <th className="px-4 py-3 text-left font-semibold text-tv-text-primary">Created</th>
                  <th className="px-4 py-3 text-right font-semibold text-tv-text-primary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tv-border">
                {campaigns.map((campaign) => (
                  <tr key={campaign.campaign_id} className="hover:bg-tv-bg-primary transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-tv-text-primary">{campaign.campaign_name}</p>
                        <p className="text-tv-text-secondary text-[11px]">{campaign.subject}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-pill px-2 py-1 text-[11px] font-semibold capitalize ${
                          campaign.status === 'sent'
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : campaign.status === 'scheduled'
                            ? 'bg-blue-500/10 text-blue-300'
                            : campaign.status === 'sending'
                            ? 'bg-yellow-500/10 text-yellow-300'
                            : campaign.status === 'draft'
                            ? 'bg-gray-500/10 text-gray-300'
                            : 'bg-red-500/10 text-red-300'
                        }`}
                      >
                        {campaign.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {campaign.recipient_count.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {campaign.opened_count.toLocaleString()} (
                      {campaign.recipient_count > 0
                        ? ((campaign.opened_count / campaign.recipient_count) * 100).toFixed(1)
                        : 0}
                      %)
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {campaign.clicked_count.toLocaleString()} (
                      {campaign.recipient_count > 0
                        ? ((campaign.clicked_count / campaign.recipient_count) * 100).toFixed(1)
                        : 0}
                      %)
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary text-[11px]">
                      {formatDate(campaign.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/marketing/emails/${campaign.campaign_id}`}
                        className="rounded-pill border border-tv-border bg-tv-bg-secondary px-3 py-1 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
