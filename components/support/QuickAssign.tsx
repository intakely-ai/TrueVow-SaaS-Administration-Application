'use client'

import { useState, useEffect, useRef } from 'react'

interface TeamMember {
  id: string
  name: string
  email: string
  role: string
  avatar?: string
}

interface QuickAssignProps {
  ticketId: string
  currentAssignee?: string
  onAssign: (userId: string) => void
  onUnassign: () => void
}

export default function QuickAssign({
  ticketId,
  currentAssignee,
  onAssign,
  onUnassign,
}: QuickAssignProps) {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function fetchTeamMembers() {
      try {
        const response = await fetch('/api/v1/support/team-members')
        if (!response.ok) return
        const data = await response.json()
        setTeamMembers(data.teamMembers || [])
      } catch (error) {
        console.error('Error fetching team members:', error)
      }
    }

    fetchTeamMembers()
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

  const filteredMembers = teamMembers.filter(
    (member) =>
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleAssign = (userId: string) => {
    onAssign(userId)
    setShowDropdown(false)
    setSearchQuery('')
  }

  const handleUnassign = () => {
    onUnassign()
    setShowDropdown(false)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Assign Button */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-1.5 rounded-md border border-tv-border bg-tv-bg-primary px-2 py-1 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary transition-colors"
      >
        {currentAssignee ? (
          <>
            <span className="h-4 w-4 rounded-full bg-tv-accent-primary/20 flex items-center justify-center text-[10px] font-semibold text-tv-accent-primary">
              {teamMembers.find((m) => m.id === currentAssignee)?.name.charAt(0).toUpperCase() || '?'}
            </span>
            <span className="max-w-[100px] truncate">
              {teamMembers.find((m) => m.id === currentAssignee)?.name || 'Assigned'}
            </span>
          </>
        ) : (
          <>
            <span className="text-tv-text-secondary">+</span>
            <span>Assign</span>
          </>
        )}
        <span className="text-[10px] text-tv-text-secondary">▼</span>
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
              placeholder="Search team members..."
              className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-2 py-1.5 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
              autoFocus
            />
          </div>

          {/* Team Members List */}
          <div className="max-h-64 overflow-y-auto">
            {currentAssignee && (
              <button
                onClick={handleUnassign}
                className="w-full text-left px-3 py-2 text-xs text-tv-text-secondary hover:bg-tv-bg-primary transition-colors flex items-center gap-2"
              >
                <span className="text-tv-text-secondary">✕</span>
                <span>Unassign</span>
              </button>
            )}
            {filteredMembers.length === 0 ? (
              <div className="px-3 py-2 text-xs text-tv-text-secondary">No team members found</div>
            ) : (
              filteredMembers.map((member) => (
                <button
                  key={member.id}
                  onClick={() => handleAssign(member.id)}
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-tv-bg-primary transition-colors flex items-center gap-2 ${
                    currentAssignee === member.id ? 'bg-tv-accent-primary/10' : ''
                  }`}
                >
                  <span className="h-6 w-6 rounded-full bg-tv-accent-primary/20 flex items-center justify-center text-[10px] font-semibold text-tv-accent-primary">
                    {member.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-tv-text-primary truncate">{member.name}</div>
                    <div className="text-[10px] text-tv-text-secondary truncate">{member.email}</div>
                  </div>
                  {currentAssignee === member.id && (
                    <span className="text-tv-accent-primary">✓</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

