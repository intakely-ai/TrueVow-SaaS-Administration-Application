'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Tool {
  id: string
  name: string
  category: 'calendar' | 'communication' | 'crm' | 'analytics' | 'compliance' | 'other'
  description: string
  status: 'enabled' | 'disabled' | 'configured' | 'error'
  provider?: string
  lastSync?: string
  usageCount?: number
}

const MOCK_TOOLS: Tool[] = [
  {
    id: 'tool-1',
    name: 'Calendar Integration',
    category: 'calendar',
    description: 'Connect Google Calendar, Office 365, or Cal.com for appointment scheduling',
    status: 'configured',
    provider: 'Google Calendar',
    lastSync: '2025-01-19T10:30:00Z',
    usageCount: 245,
  },
  {
    id: 'tool-2',
    name: 'Email Integration',
    category: 'communication',
    description: 'SendGrid SMTP configuration for transactional and marketing emails',
    status: 'configured',
    provider: 'SendGrid',
    lastSync: '2025-01-19T09:15:00Z',
    usageCount: 1234,
  },
  {
    id: 'tool-7',
    name: 'HelpScout Integration',
    category: 'communication',
    description: 'Sync support tickets and conversations from HelpScout',
    status: 'enabled',
    provider: 'HelpScout',
    lastSync: '2025-01-19T11:00:00Z',
    usageCount: 342,
  },
  {
    id: 'tool-3',
    name: 'Phone Integration',
    category: 'communication',
    description: 'Twilio phone number management and call routing',
    status: 'configured',
    provider: 'Twilio',
    lastSync: '2025-01-19T10:45:00Z',
    usageCount: 892,
  },
  {
    id: 'tool-4',
    name: 'CRM Integration',
    category: 'crm',
    description: 'Connect with Clio, PracticePanther, or other legal CRM systems',
    status: 'enabled',
    provider: 'Clio',
    lastSync: '2025-01-19T08:00:00Z',
    usageCount: 156,
  },
  {
    id: 'tool-5',
    name: 'Analytics Dashboard',
    category: 'analytics',
    description: 'Usage analytics, performance metrics, and reporting tools',
    status: 'enabled',
    usageCount: 567,
  },
  {
    id: 'tool-6',
    name: 'Compliance Monitor',
    category: 'compliance',
    description: 'TCPA, HIPAA, and Bar compliance tracking and alerts',
    status: 'enabled',
    usageCount: 89,
  },
]

export default function ToolsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const filteredTools =
    selectedCategory === 'all'
      ? MOCK_TOOLS
      : MOCK_TOOLS.filter((t) => t.category === selectedCategory)

  const enabledTools = MOCK_TOOLS.filter((t) => t.status === 'enabled' || t.status === 'configured').length
  const totalUsage = MOCK_TOOLS.reduce((sum, t) => sum + (t.usageCount || 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Tools & Integrations</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Configure, enable, and manage third-party integrations and internal tools.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Refresh Status
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Tools</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{MOCK_TOOLS.length}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Enabled</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{enabledTools}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Usage</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalUsage.toLocaleString()}</p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
            selectedCategory === 'all'
              ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All Categories
        </button>
        {Array.from(new Set(MOCK_TOOLS.map((t) => t.category))).map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedCategory === category
                ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
            }`}
          >
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredTools.map((tool) => {
          const statusColor =
            tool.status === 'configured' || tool.status === 'enabled'
              ? 'bg-emerald-500/10 text-emerald-300'
              : tool.status === 'error'
              ? 'bg-red-500/10 text-red-300'
              : 'bg-tv-bg-primary text-tv-text-secondary'
          const statusLabel =
            tool.status === 'configured'
              ? 'Configured'
              : tool.status === 'enabled'
              ? 'Enabled'
              : tool.status === 'error'
              ? 'Error'
              : 'Disabled'
          return (
            <div
              key={tool.id}
              className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-tv-text-primary">{tool.name}</h3>
                    <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                      {statusLabel}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-tv-text-secondary">{tool.description}</p>
                  {tool.provider && (
                    <p className="mt-2 text-[11px] text-tv-text-secondary">
                      Provider: <span className="font-medium text-tv-text-primary">{tool.provider}</span>
                    </p>
                  )}
                  {tool.lastSync && (
                    <p className="mt-1 text-[11px] text-tv-text-secondary">
                      Last sync: {new Date(tool.lastSync).toLocaleDateString()}
                    </p>
                  )}
                  {tool.usageCount !== undefined && (
                    <p className="mt-1 text-[11px] text-tv-text-secondary">
                      Usage: <span className="font-medium text-tv-text-primary">{tool.usageCount.toLocaleString()}</span>
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button className="flex-1 rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                  Configure
                </button>
                <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                  {tool.status === 'enabled' || tool.status === 'configured' ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

