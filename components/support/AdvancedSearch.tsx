'use client'

import { useState } from 'react'

interface AdvancedSearchProps {
  onSearch: (filters: SearchFilters) => void
  onClose: () => void
}

export interface SearchFilters {
  query?: string
  tenantId?: string
  status?: string
  priority?: string
  channel?: string
  assignedTo?: string
  category?: string
  dateFrom?: string
  dateTo?: string
  tags?: string[]
}

export default function AdvancedSearch({ onSearch, onClose }: AdvancedSearchProps) {
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    status: '',
    priority: '',
    channel: '',
    assignedTo: '',
    category: '',
    dateFrom: '',
    dateTo: '',
    tags: [],
  })

  const [showFilters, setShowFilters] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch(filters)
    onClose()
  }

  const handleReset = () => {
    setFilters({
      query: '',
      status: '',
      priority: '',
      channel: '',
      assignedTo: '',
      category: '',
      dateFrom: '',
      dateTo: '',
      tags: [],
    })
  }

  return (
    <div className="rounded-lg border border-tv-border bg-tv-bg-primary p-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Quick Search */}
        <div>
          <label className="block text-xs font-medium text-tv-text-primary mb-1">
            Search
          </label>
          <input
            type="text"
            value={filters.query || ''}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            placeholder="Search in subject, description, or messages..."
            className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
          />
        </div>

        {/* Toggle Advanced Filters */}
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className="text-xs text-tv-accent-primary hover:underline"
        >
          {showFilters ? '▼ Hide' : '▶ Show'} Advanced Filters
        </button>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="space-y-4 pt-2 border-t border-tv-border">
            <div className="grid grid-cols-2 gap-4">
              {/* Status */}
              <div>
                <label className="block text-xs font-medium text-tv-text-primary mb-1">
                  Status
                </label>
                <select
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-xs font-medium text-tv-text-primary mb-1">
                  Priority
                </label>
                <select
                  value={filters.priority || ''}
                  onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="">All Priorities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              {/* Channel */}
              <div>
                <label className="block text-xs font-medium text-tv-text-primary mb-1">
                  Channel
                </label>
                <select
                  value={filters.channel || ''}
                  onChange={(e) => setFilters({ ...filters, channel: e.target.value })}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="">All Channels</option>
                  <option value="email">Email</option>
                  <option value="sms">SMS</option>
                  <option value="chat">Chat</option>
                  <option value="call">Call</option>
                  <option value="facebook">Facebook</option>
                  <option value="form">Form</option>
                </select>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-medium text-tv-text-primary mb-1">
                  Category
                </label>
                <select
                  value={filters.category || ''}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                >
                  <option value="">All Categories</option>
                  <option value="technical">Technical</option>
                  <option value="billing">Billing</option>
                  <option value="sales">Sales</option>
                  <option value="marketing">Marketing</option>
                  <option value="general">General</option>
                </select>
              </div>
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-tv-text-primary mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={filters.dateFrom || ''}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-tv-text-primary mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={filters.dateTo || ''}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                  className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                />
              </div>
            </div>

            {/* Assigned To */}
            <div>
              <label className="block text-xs font-medium text-tv-text-primary mb-1">
                Assigned To
              </label>
              <input
                type="text"
                value={filters.assignedTo || ''}
                onChange={(e) => setFilters({ ...filters, assignedTo: e.target.value })}
                placeholder="User email or name..."
                className="w-full rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-tv-border">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-tv-accent-primary px-4 py-2 text-xs font-medium text-tv-text-primary hover:bg-tv-accent-primary/90"
          >
            Search
          </button>
        </div>
      </form>
    </div>
  )
}

