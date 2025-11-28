'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'

interface MarketingCampaign {
  campaign_id: string
  campaign_name: string
  campaign_type?: string
  channel: string
  status: string
  start_date?: string
  end_date?: string
  budget_amount?: number
  spend_amount?: number
  conversions?: number
  target_audience?: any
  goal_type?: string
  goal_value?: number
  current_value?: number
}

export default function MarketingCampaignsPage() {
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'active' | 'draft'>('all')

  useEffect(() => {
    fetchCampaigns()
  }, [filter])

  async function fetchCampaigns() {
    try {
      const url = filter === 'all'
        ? '/api/v1/marketing/campaigns'
        : `/api/v1/marketing/campaigns?status=${filter}`
      
      const response = await fetch(url)
      const data = await response.json()
      setCampaigns(data.campaigns || [])
    } catch (error) {
      console.error('Error fetching campaigns:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-tv-accent-primary border-r-transparent"></div>
          <p className="mt-4 text-tv-text-secondary">Loading...</p>
        </div>
      </div>
    )
  }

  const active = campaigns.filter(c => c.status === 'active').length
  const totalSpend = campaigns.reduce((sum, c) => sum + (parseFloat(c.spend_amount?.toString() || '0')), 0)
  const totalConversions = campaigns.reduce((sum, c) => sum + (c.conversions || 0), 0)

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">
            Marketing Campaigns
          </h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage marketing campaigns, automation, and GTM strategies
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/marketing/gtm-strategies"
            className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            GTM Strategies
          </Link>
          <button className="rounded-pill bg-tv-accent-primary px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#7a3dff]">
            + Create Campaign
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Active Campaigns
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-primary">
            {active}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total Spend
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
            {formatCurrency(totalSpend)}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
            Total Conversions
          </div>
          <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
            {totalConversions}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'all'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('active')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'active'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setFilter('draft')}
          className={`rounded-pill px-4 py-2 text-xs font-medium ${
            filter === 'draft'
              ? 'bg-tv-accent-primary text-white'
              : 'border border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          Draft
        </button>
      </div>

      {/* Campaigns Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full border-t border-tv-border text-sm">
            <thead className="bg-tv-bg-secondary">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Campaign Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Type/Channel
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Budget
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Spend
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Conversions
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                  Period
                </th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length > 0 ? (
                campaigns.map((campaign, idx) => (
                  <tr
                    key={campaign.campaign_id}
                    className={`border-t border-tv-border transition-colors ${
                      idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                    } hover:bg-tv-accent-primary/5`}
                  >
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {campaign.campaign_name}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {campaign.campaign_type || campaign.channel}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        campaign.status === 'active'
                          ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                          : campaign.status === 'completed'
                          ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                          : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                      }`}>
                        {campaign.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-primary">
                      {campaign.budget_amount ? formatCurrency(campaign.budget_amount) : 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {campaign.spend_amount ? formatCurrency(campaign.spend_amount) : '$0'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-accent-secondary">
                      {campaign.conversions || 0}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3 text-sm text-tv-text-secondary">
                      {campaign.start_date ? formatDate(campaign.start_date) : 'N/A'}
                      {campaign.end_date && ` - ${formatDate(campaign.end_date)}`}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-6 text-center text-sm text-tv-text-secondary">
                    No campaigns found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

