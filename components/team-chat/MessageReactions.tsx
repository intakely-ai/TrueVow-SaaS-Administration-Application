'use client'

import { useState } from 'react'

interface MessageReactionsProps {
  channelId: string
  messageId: string
  reactions?: Record<string, string[]>
  currentUserId: string
}

const COMMON_EMOJIS = ['👍', '❤️', '😄', '🎉', '👏', '🔥', '💯', '✅']

export default function MessageReactions({
  channelId,
  messageId,
  reactions = {},
  currentUserId,
}: MessageReactionsProps) {
  const [localReactions, setLocalReactions] = useState(reactions)
  const [showPicker, setShowPicker] = useState(false)

  async function handleReaction(emoji: string) {
    try {
      const response = await fetch(
        `/api/v1/team-chat/channels/${channelId}/messages/${messageId}/reactions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emoji, action: 'toggle' }),
        }
      )

      if (!response.ok) throw new Error('Failed to update reaction')

      const data = await response.json()
      setLocalReactions(data.message.reactions || {})
    } catch (error: any) {
      console.error('Error updating reaction:', error)
    }
  }

  const hasReactions = Object.keys(localReactions).length > 0

  return (
    <div className="mt-2 flex items-center gap-1">
      {hasReactions && (
        <div className="flex flex-wrap gap-1">
          {Object.entries(localReactions).map(([emoji, userIds]) => {
            const isReacted = Array.isArray(userIds) && userIds.includes(currentUserId)
            return (
              <button
                key={emoji}
                onClick={() => handleReaction(emoji)}
                className={`rounded-pill border px-2 py-0.5 text-xs transition-colors ${
                  isReacted
                    ? 'border-tv-accent-primary bg-tv-accent-primary/20 text-tv-accent-primary'
                    : 'border-tv-border bg-tv-bg-primary hover:bg-tv-bg-secondary'
                }`}
              >
                {emoji} {Array.isArray(userIds) ? userIds.length : 0}
              </button>
            )
          })}
        </div>
      )}
      <button
        onClick={() => setShowPicker(!showPicker)}
        className="rounded-pill border border-tv-border bg-tv-bg-primary px-2 py-0.5 text-xs text-tv-text-secondary hover:bg-tv-bg-secondary"
      >
        {showPicker ? '−' : '+'}
      </button>
      {showPicker && (
        <div className="absolute z-10 mt-1 flex gap-1 rounded-lg border border-tv-border bg-tv-bg-secondary p-2 shadow-lg">
          {COMMON_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => {
                handleReaction(emoji)
                setShowPicker(false)
              }}
              className="rounded p-1 text-lg hover:bg-tv-bg-primary"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

