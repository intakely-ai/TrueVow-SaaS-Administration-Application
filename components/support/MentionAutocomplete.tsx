'use client'

import { useState, useEffect, useRef } from 'react'

interface TeamMember {
  id: string
  name: string
  email: string
}

interface MentionAutocompleteProps {
  value: string
  onChange: (value: string) => void
  onMention: (userId: string, userName: string) => void
}

export function useMentionAutocomplete(
  value: string,
  onChange: (value: string) => void
) {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestions, setSuggestions] = useState<TeamMember[]>([])
  const [mentionStart, setMentionStart] = useState<number | null>(null)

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

  // Detect @ mentions
  useEffect(() => {
    const cursorPos = value.length // TODO: Get actual cursor position
    const textBeforeCursor = value.substring(0, cursorPos)
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/)

    if (mentionMatch) {
      const query = mentionMatch[1].toLowerCase()
      const filtered = teamMembers.filter(
        (member) =>
          member.name.toLowerCase().includes(query) ||
          member.email.toLowerCase().includes(query)
      )
      setSuggestions(filtered)
      setShowSuggestions(filtered.length > 0)
      setMentionStart(cursorPos - mentionMatch[0].length)
    } else {
      setShowSuggestions(false)
      setMentionStart(null)
    }
  }, [value, teamMembers])

  const insertMention = (member: TeamMember) => {
    if (mentionStart === null) return

    const beforeMention = value.substring(0, mentionStart)
    const afterMention = value.substring(mentionStart + (value.substring(mentionStart).match(/@\w*/)?.[0]?.length || 0))
    const newValue = `${beforeMention}@${member.name} ${afterMention}`
    onChange(newValue)
    setShowSuggestions(false)
  }

  return {
    showSuggestions,
    suggestions,
    insertMention,
  }
}

