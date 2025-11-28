'use client'

import { useState, useEffect } from 'react'
import { adminSupabase } from '@/lib/supabaseClient'

interface TeamMember {
  admin_id: string
  name: string
  email: string
  role: string
}

interface AddParticipantProps {
  ticketId: string
  currentParticipants: string[]
  onParticipantAdded: () => void
}

export default function AddParticipant({
  ticketId,
  currentParticipants,
  onParticipantAdded,
}: AddParticipantProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [adding, setAdding] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      fetchTeamMembers()
    }
  }, [isOpen])

  async function fetchTeamMembers() {
    try {
      setLoading(true)
      const { data, error } = await adminSupabase
        .from('system_admin_users')
        .select('admin_id, name, email, role')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      setTeamMembers(data || [])
    } catch (error: any) {
      console.error('Error fetching team members:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleAddParticipant(userId: string) {
    try {
      setAdding(userId)
      const response = await fetch(`/api/v1/support/tickets/${ticketId}/participants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      })

      if (!response.ok) throw new Error('Failed to add participant')
      setIsOpen(false)
      setSearchQuery('')
      onParticipantAdded()
    } catch (error: any) {
      console.error('Error adding participant:', error)
      alert('Failed to add participant: ' + error.message)
    } finally {
      setAdding(null)
    }
  }

  const filteredMembers = teamMembers.filter((member) => {
    const matchesSearch =
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase())
    const notAlreadyParticipant = !currentParticipants.includes(member.admin_id)
    return matchesSearch && notAlreadyParticipant
  })

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg border border-tv-border bg-tv-bg-secondary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Add to conversation
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full z-20 mt-2 w-80 rounded-lg border border-tv-border bg-tv-bg-secondary shadow-lg">
            <div className="p-3">
              <input
                type="text"
                placeholder="Search team members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:outline-none focus:ring-2 focus:ring-tv-accent-primary"
                autoFocus
              />
            </div>
            <div className="max-h-64 overflow-y-auto">
              {loading ? (
                <div className="p-4 text-center text-sm text-tv-text-secondary">Loading...</div>
              ) : filteredMembers.length === 0 ? (
                <div className="p-4 text-center text-sm text-tv-text-secondary">
                  {searchQuery ? 'No members found' : 'All team members are already in this conversation'}
                </div>
              ) : (
                filteredMembers.map((member) => (
                  <button
                    key={member.admin_id}
                    onClick={() => handleAddParticipant(member.admin_id)}
                    disabled={adding === member.admin_id}
                    className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-tv-bg-primary disabled:opacity-50"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-tv-accent-primary/20 text-xs font-semibold text-tv-accent-primary">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-tv-text-primary">{member.name}</div>
                      <div className="text-xs text-tv-text-secondary">{member.email}</div>
                    </div>
                    {adding === member.admin_id && (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-tv-accent-primary border-t-transparent" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

