'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Campaign {
  id: string
  name: string
  status: 'draft' | 'active' | 'paused' | 'completed'
  startDate: string
  endDate: string
  budget: number
  spend: number
  impressions: number
  clicks: number
  conversions: number
  ctr: number
  cpc: number
}

const MOCK_LINKEDIN_CAMPAIGNS: Campaign[] = [
  {
    id: 'camp-1',
    name: 'Q1 Legal Tech Awareness',
    status: 'active',
    startDate: '2025-01-01',
    endDate: '2025-03-31',
    budget: 5000,
    spend: 3200,
    impressions: 45000,
    clicks: 890,
    conversions: 24,
    ctr: 1.98,
    cpc: 3.6,
  },
  {
    id: 'camp-2',
    name: 'Personal Injury Attorney Targeting',
    status: 'active',
    startDate: '2025-01-15',
    endDate: '2025-02-15',
    budget: 3000,
    spend: 2000,
    impressions: 28000,
    clicks: 560,
    conversions: 18,
    ctr: 2.0,
    cpc: 3.57,
  },
]

export default function LinkedInOutreachPage() {
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)

  const totalSpend = MOCK_LINKEDIN_CAMPAIGNS.reduce((sum, c) => sum + c.spend, 0)
  const totalImpressions = MOCK_LINKEDIN_CAMPAIGNS.reduce((sum, c) => sum + c.impressions, 0)
  const totalClicks = MOCK_LINKEDIN_CAMPAIGNS.reduce((sum, c) => sum + c.clicks, 0)
  const totalConversions = MOCK_LINKEDIN_CAMPAIGNS.reduce((sum, c) => sum + c.conversions, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/marketing"
              className="text-xs text-tv-text-secondary hover:text-tv-text-primary"
            >
              Marketing
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <Link
              href="/marketing/outreach"
              className="text-xs text-tv-text-secondary hover:text-tv-text-primary"
            >
              Outreach
            </Link>
            <span className="text-xs text-tv-text-secondary">/</span>
            <span className="text-xs font-medium text-tv-text-primary">LinkedIn</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-tv-text-primary">LinkedIn Campaigns</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Track LinkedIn advertising campaigns, engagement, and conversion metrics.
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

      {/* Stats Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Spend</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">${totalSpend.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Impressions</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalImpressions.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Clicks</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalClicks.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Conversions</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalConversions}</p>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Active Campaigns</h2>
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
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Dates</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Budget</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Spend</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Impressions</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Clicks</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">CTR</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Conversions</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_LINKEDIN_CAMPAIGNS.map((campaign, idx) => {
                const statusColor =
                  campaign.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : campaign.status === 'paused'
                    ? 'bg-tv-accent-warning/10 text-tv-accent-warning'
                    : campaign.status === 'completed'
                    ? 'bg-tv-accent-primary/10 text-tv-accent-primary'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                return (
                  <tr
                    key={campaign.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{campaign.name}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-tv-text-secondary">
                      {new Date(campaign.startDate).toLocaleDateString()} -{' '}
                      {new Date(campaign.endDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${campaign.budget.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      ${campaign.spend.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {campaign.impressions.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">
                      {campaign.clicks.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-tv-text-secondary">{campaign.ctr}%</td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {campaign.conversions}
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

