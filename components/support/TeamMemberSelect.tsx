'use client'

import { useState, useEffect } from 'react'

interface TeamMember {
  id: string
  name: string
  email: string
  role: string
}

interface TeamMemberSelectProps {
  value: string
  onChange: (userId: string) => void
  disabled?: boolean
}

export default function TeamMemberSelect({ value, onChange, disabled }: TeamMemberSelectProps) {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchTeamMembers() {
      try {
        setLoading(true)
        const response = await fetch('/api/v1/support/team-members')
        if (!response.ok) throw new Error('Failed to fetch team members')
        const data = await response.json()
        setTeamMembers(data.teamMembers || [])
      } catch (error: any) {
        console.error('Error fetching team members:', error)
        setTeamMembers([])
      } finally {
        setLoading(false)
      }
    }

    fetchTeamMembers()
  }, [])

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || loading}
      className="rounded-md border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
    >
      <option value="">Unassigned</option>
      {teamMembers.map((member) => (
        <option key={member.id} value={member.id}>
          {member.name} ({member.role})
        </option>
      ))}
    </select>
  )
}

