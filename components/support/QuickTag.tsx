'use client'

import { useState, useEffect, useRef } from 'react'

interface Tag {
  id: string
  name: string
  color: string
}

interface QuickTagProps {
  ticketId: string
  currentTags?: string[]
  onTag: (tagId: string) => void
  onUntag: (tagId: string) => void
}

const DEFAULT_TAGS: Tag[] = [
  { id: 'urgent', name: 'Urgent', color: 'bg-red-500/10 text-red-300' },
  { id: 'follow-up', name: 'Follow Up', color: 'bg-blue-500/10 text-blue-300' },
  { id: 'billing', name: 'Billing', color: 'bg-yellow-500/10 text-yellow-300' },
  { id: 'technical', name: 'Technical', color: 'bg-purple-500/10 text-purple-300' },
  { id: 'feature-request', name: 'Feature Request', color: 'bg-green-500/10 text-green-300' },
  { id: 'bug', name: 'Bug', color: 'bg-orange-500/10 text-orange-300' },
]

export default function QuickTag({
  ticketId,
  currentTags = [],
  onTag,
  onUntag,
}: QuickTagProps) {
  const [tags, setTags] = useState<Tag[]>(DEFAULT_TAGS)
  const [showDropdown, setShowDropdown] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Fetch tags from central tag management system
  useEffect(() => {
    async function fetchTags() {
      try {
        const response = await fetch('/api/v1/tags?category=support&is_active=true')
        if (!response.ok) return
        const data = await response.json()
        
        // Transform API tags to component format
        const apiTags: Tag[] = (data.tags || []).map((t: any) => ({
          id: t.tag_id,
          name: t.tag_name,
          color: t.color || 'bg-tv-bg-primary text-tv-text-secondary',
        }))
        
        // Merge with default tags (avoid duplicates)
        const allTags = [...DEFAULT_TAGS, ...apiTags.filter(apiTag => 
          !DEFAULT_TAGS.some(defaultTag => defaultTag.id === apiTag.id)
        )]
        
        setTags(allTags)
      } catch (error) {
        console.error('Error fetching tags:', error)
        // Fallback to default tags
      }
    }

    fetchTags()
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
        setSearchQuery('')
      }
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showDropdown])

  const filteredTags = tags.filter((tag) =>
    tag.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleTag = (tagId: string) => {
    if (currentTags.includes(tagId)) {
      onUntag(tagId)
    } else {
      onTag(tagId)
    }
    setShowDropdown(false)
    setSearchQuery('')
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Tag Button */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-1.5 rounded-md border border-tv-border bg-tv-bg-primary px-2 py-1 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary transition-colors"
      >
        <span className="text-tv-text-secondary">🏷️</span>
        <span>Tag</span>
        {currentTags.length > 0 && (
          <span className="rounded-full bg-tv-accent-primary px-1.5 py-0.5 text-[10px] font-semibold text-tv-text-primary">
            {currentTags.length}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute top-full left-0 mt-1 w-64 rounded-lg border border-tv-border bg-tv-bg-secondary shadow-lg z-50">
          {/* Search */}
          <div className="p-2 border-b border-tv-border">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tags..."
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-2 py-1.5 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
              autoFocus
            />
          </div>

          {/* Tags List */}
          <div className="max-h-64 overflow-y-auto p-2">
            {filteredTags.length === 0 ? (
              <div className="px-2 py-1 text-xs text-tv-text-secondary">No tags found</div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {filteredTags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => handleTag(tag.id)}
                    className={`rounded-pill px-2 py-1 text-[10px] font-medium transition-colors ${
                      currentTags.includes(tag.id)
                        ? `${tag.color} border border-current`
                        : 'bg-tv-bg-primary text-tv-text-secondary border border-tv-border hover:bg-tv-bg-secondary'
                    }`}
                  >
                    {tag.name}
                    {currentTags.includes(tag.id) && ' ✓'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

