'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Tag {
  id: string
  name: string
  color: string
  category: 'tenant' | 'lead' | 'contact' | 'ticket' | 'task' | 'general'
  usageCount: number
  createdAt: string
}

const MOCK_TAGS: Tag[] = [
  {
    id: 'tag-1',
    name: 'VIP',
    color: 'bg-purple-500',
    category: 'tenant',
    usageCount: 12,
    createdAt: '2024-01-15',
  },
  {
    id: 'tag-2',
    name: 'Onboarding',
    color: 'bg-blue-500',
    category: 'tenant',
    usageCount: 8,
    createdAt: '2024-02-20',
  },
  {
    id: 'tag-3',
    name: 'At Risk',
    color: 'bg-red-500',
    category: 'tenant',
    usageCount: 3,
    createdAt: '2024-03-10',
  },
  {
    id: 'tag-4',
    name: 'Personal Injury',
    color: 'bg-emerald-500',
    category: 'lead',
    usageCount: 24,
    createdAt: '2024-01-05',
  },
]

export default function TagsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [showAddModal, setShowAddModal] = useState(false)

  const filteredTags =
    selectedCategory === 'all'
      ? MOCK_TAGS
      : MOCK_TAGS.filter((t) => t.category === selectedCategory)

  const totalTags = MOCK_TAGS.length
  const totalUsage = MOCK_TAGS.reduce((sum, t) => sum + t.usageCount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Tags</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage tags for categorizing and organizing tenants, leads, contacts, tickets, and tasks.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Create Tag
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Tags</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalTags}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Usage</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalUsage}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Categories</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {Array.from(new Set(MOCK_TAGS.map((t) => t.category))).length}
          </p>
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
        {Array.from(new Set(MOCK_TAGS.map((t) => t.category))).map((category) => (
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

      {/* Tags Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredTags.map((tag) => (
          <div
            key={tag.id}
            className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className={`h-4 w-4 rounded-full ${tag.color}`} />
                <div>
                  <h3 className="font-semibold text-tv-text-primary">{tag.name}</h3>
                  <p className="mt-1 text-[11px] text-tv-text-secondary capitalize">{tag.category}</p>
                </div>
              </div>
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                Edit
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-tv-text-secondary">Usage:</span>
              <span className="font-medium text-tv-text-primary">{tag.usageCount} items</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

