'use client'

import { useState, useEffect } from 'react'

interface Tag {
  tag_id: string
  tag_name: string
  category: string
  color: string
  description?: string
  is_active: boolean
  metadata?: any
}

export default function TagsManagementPage() {
  const [tags, setTags] = useState<Tag[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingTag, setEditingTag] = useState<Tag | null>(null)

  const categories = ['all', 'support', 'contact', 'lead', 'tenant', 'general']

  useEffect(() => {
    fetchTags()
  }, [selectedCategory])

  async function fetchTags() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (selectedCategory !== 'all') {
        params.append('category', selectedCategory)
      }
      params.append('is_active', 'true')

      const response = await fetch(`/api/v1/tags?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch tags')
      const data = await response.json()
      setTags(data.tags || [])
    } catch (error: any) {
      console.error('Error fetching tags:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateTag(tagData: Partial<Tag>) {
    try {
      const response = await fetch('/api/v1/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tagData),
      })
      if (!response.ok) throw new Error('Failed to create tag')
      await fetchTags()
      setShowCreateModal(false)
    } catch (error: any) {
      console.error('Error creating tag:', error)
      alert('Failed to create tag: ' + error.message)
    }
  }

  async function handleUpdateTag(tagId: string, updates: Partial<Tag>) {
    try {
      const response = await fetch(`/api/v1/tags?id=${tagId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      if (!response.ok) throw new Error('Failed to update tag')
      await fetchTags()
      setEditingTag(null)
    } catch (error: any) {
      console.error('Error updating tag:', error)
      alert('Failed to update tag: ' + error.message)
    }
  }

  async function handleDeleteTag(tagId: string) {
    if (!confirm('Are you sure you want to delete this tag?')) return

    try {
      const response = await fetch(`/api/v1/tags?id=${tagId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Failed to delete tag')
      await fetchTags()
    } catch (error: any) {
      console.error('Error deleting tag:', error)
      alert('Failed to delete tag: ' + error.message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Tag Management</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Central tag management system - use tags across support, contacts, leads, tenants, and more.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-sm font-medium text-tv-text-primary shadow-md"
        >
          + Create Tag
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedCategory === cat
                ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                : 'border-tv-border bg-tv-bg-primary text-tv-text-secondary hover:bg-tv-bg-secondary'
            }`}
          >
            {cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      {/* Tags List */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6">
        {loading ? (
          <div className="text-center py-8 text-sm text-tv-text-secondary">Loading tags...</div>
        ) : tags.length === 0 ? (
          <div className="text-center py-8 text-sm text-tv-text-secondary">No tags found</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tags.map((tag) => (
              <div
                key={tag.tag_id}
                className="rounded-lg border border-tv-border bg-tv-bg-primary p-4"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex rounded-pill px-2 py-1 text-xs font-medium"
                      style={{ backgroundColor: tag.color + '20', color: tag.color }}
                    >
                      {tag.tag_name}
                    </span>
                    <span className="text-[10px] text-tv-text-secondary">({tag.category})</span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditingTag(tag)}
                      className="text-xs text-tv-text-secondary hover:text-tv-text-primary"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteTag(tag.tag_id)}
                      className="text-xs text-tv-text-secondary hover:text-red-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {tag.description && (
                  <p className="text-xs text-tv-text-secondary mb-2">{tag.description}</p>
                )}
                {tag.metadata && Object.keys(tag.metadata).length > 0 && (
                  <div className="text-[10px] text-tv-text-secondary">
                    <strong>Metadata:</strong> {JSON.stringify(tag.metadata)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingTag) && (
        <TagModal
          tag={editingTag}
          onSave={(tagData) => {
            if (editingTag) {
              handleUpdateTag(editingTag.tag_id, tagData)
            } else {
              handleCreateTag(tagData)
            }
          }}
          onClose={() => {
            setShowCreateModal(false)
            setEditingTag(null)
          }}
        />
      )}
    </div>
  )
}

// Tag Modal Component
function TagModal({ tag, onSave, onClose }: { tag: Tag | null; onSave: (data: Partial<Tag>) => void; onClose: () => void }) {
  const [formData, setFormData] = useState({
    tag_name: tag?.tag_name || '',
    category: tag?.category || 'support',
    color: tag?.color || '#6B7280',
    description: tag?.description || '',
    is_active: tag?.is_active !== undefined ? tag.is_active : true,
  })

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-tv-bg-secondary rounded-lg border border-tv-border p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold text-tv-text-primary mb-4">
          {tag ? 'Edit Tag' : 'Create Tag'}
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-tv-text-secondary mb-1">
              Tag Name
            </label>
            <input
              type="text"
              value={formData.tag_name}
              onChange={(e) => setFormData({ ...formData, tag_name: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-tv-text-secondary mb-1">
              Category
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            >
              <option value="support">Support</option>
              <option value="contact">Contact</option>
              <option value="lead">Lead</option>
              <option value="tenant">Tenant</option>
              <option value="general">General</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-tv-text-secondary mb-1">
              Color
            </label>
            <input
              type="color"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              className="w-full h-10 rounded-md border border-tv-border"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-tv-text-secondary mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="rounded border-tv-border"
            />
            <label className="text-xs text-tv-text-secondary">Active</label>
          </div>
        </div>
        <div className="flex gap-2 mt-6">
          <button
            onClick={onClose}
            className="flex-1 rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 text-sm font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(formData)}
            className="flex-1 rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-sm font-medium text-tv-text-primary shadow-md"
          >
            {tag ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  )
}

