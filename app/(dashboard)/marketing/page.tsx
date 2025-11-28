'use client'

import { useState } from 'react'
import Link from 'next/link'

type MarketingTabId = 'overview' | 'outreach' | 'emails' | 'sms' | 'whatsapp' | 'blogs' | 'videos'

const MARKETING_TABS: { id: MarketingTabId; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'outreach', label: 'Outreach', icon: '📢' },
  { id: 'emails', label: 'Emails', icon: '📧' },
  { id: 'sms', label: 'SMS', icon: '💬' },
  { id: 'whatsapp', label: 'WhatsApp', icon: '💚' },
  { id: 'blogs', label: 'Blogs', icon: '📝' },
  { id: 'videos', label: 'Videos', icon: '🎥' },
]

const MOCK_MARKETING_STATS = {
  totalCampaigns: 12,
  activeCampaigns: 5,
  totalSpend: 15420,
  totalImpressions: 245000,
  totalClicks: 3420,
  totalConversions: 89,
  averageCTR: 1.4,
  averageCPC: 4.51,
}

export default function MarketingPage() {
  const [activeTab, setActiveTab] = useState<MarketingTabId>('overview')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Marketing</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage marketing campaigns, track performance, and analyze engagement across all channels.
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-tv-border pb-2">
        {MARKETING_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stats Row */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Total Campaigns</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {MOCK_MARKETING_STATS.totalCampaigns}
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                {MOCK_MARKETING_STATS.activeCampaigns} active
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Total Spend</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                ${MOCK_MARKETING_STATS.totalSpend.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">Last 30 days</p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Total Impressions</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {MOCK_MARKETING_STATS.totalImpressions.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                {MOCK_MARKETING_STATS.totalClicks.toLocaleString()} clicks
              </p>
            </div>
            <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
              <p className="text-xs text-tv-text-secondary">Conversions</p>
              <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
                {MOCK_MARKETING_STATS.totalConversions}
              </p>
              <p className="mt-1 text-[11px] text-tv-text-secondary">
                {MOCK_MARKETING_STATS.averageCTR}% CTR
              </p>
            </div>
          </div>

          {/* Attribution Link */}
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-tv-text-primary">Marketing Attribution</h2>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Track which marketing channels drive the most leads and revenue with ROI analysis.
                </p>
              </div>
              <Link
                href="/marketing/attribution"
                className="inline-flex items-center gap-2 rounded-pill border border-tv-accent-primary bg-tv-accent-primary/15 px-4 py-2 text-xs font-medium text-tv-accent-primary hover:bg-tv-accent-primary/25"
              >
                View Attribution Dashboard →
              </Link>
            </div>
          </div>

          {/* Channel Performance */}
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">Channel Performance</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Performance metrics across all marketing channels.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                { name: 'LinkedIn', spend: 5200, impressions: 45000, clicks: 890, conversions: 24 },
                { name: 'Facebook', spend: 4200, impressions: 68000, clicks: 1200, conversions: 32 },
                { name: 'Google', spend: 3800, impressions: 95000, clicks: 980, conversions: 18 },
                { name: 'Instagram', spend: 2220, impressions: 37000, clicks: 350, conversions: 15 },
              ].map((channel) => (
                <div
                  key={channel.name}
                  className="rounded-lg border border-tv-border bg-tv-bg-primary p-4"
                >
                  <h3 className="text-sm font-semibold text-tv-text-primary">{channel.name}</h3>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-tv-text-secondary">Spend:</span>
                      <span className="font-medium text-tv-text-primary">${channel.spend.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-tv-text-secondary">Impressions:</span>
                      <span className="font-medium text-tv-text-primary">{channel.impressions.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-tv-text-secondary">Clicks:</span>
                      <span className="font-medium text-tv-text-primary">{channel.clicks.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-tv-text-secondary">Conversions:</span>
                      <span className="font-medium text-tv-text-primary">{channel.conversions}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Outreach Tab */}
      {activeTab === 'outreach' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">Social Media Outreach</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Manage campaigns across LinkedIn, Facebook, Google, and Instagram.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                { id: 'linkedin', name: 'LinkedIn', icon: '💼', color: 'bg-blue-500/10 text-blue-300' },
                { id: 'facebook', name: 'Facebook', icon: '📘', color: 'bg-blue-600/10 text-blue-400' },
                { id: 'google', name: 'Google Ads', icon: '🔍', color: 'bg-emerald-500/10 text-emerald-300' },
                { id: 'instagram', name: 'Instagram', icon: '📷', color: 'bg-pink-500/10 text-pink-300' },
              ].map((channel) => (
                <Link
                  key={channel.id}
                  href={`/marketing/outreach/${channel.id}`}
                  className="rounded-lg border border-tv-border bg-tv-bg-primary p-6 shadow-soft transition-all hover:border-tv-accent-primary hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{channel.icon}</span>
                    <div>
                      <h3 className="text-sm font-semibold text-tv-text-primary">{channel.name}</h3>
                      <p className="mt-1 text-[11px] text-tv-text-secondary">View campaigns →</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Emails Tab */}
      {activeTab === 'emails' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">Email Marketing</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Manage email campaigns, newsletters, and drip sequences.
            </p>
            <div className="mt-4">
              <Link
                href="/marketing/emails"
                className="inline-flex items-center gap-2 rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
              >
                View Email Dashboard →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Placeholder for other tabs */}
      {activeTab !== 'overview' && activeTab !== 'outreach' && activeTab !== 'emails' && (
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary">
            {MARKETING_TABS.find((t) => t.id === activeTab)?.label}
          </h2>
          <p className="mt-1 text-xs text-tv-text-secondary">
            This section will be implemented in the next iteration.
          </p>
        </div>
      )}
    </div>
  )
}

