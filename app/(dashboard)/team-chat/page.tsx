'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Channel {
  channel_id: string
  channel_name: string
  channel_slug: string
  channel_description?: string
  channel_type: 'public' | 'private' | 'topic' | 'customer'
  category?: string
  member_count: number
  message_count: number
  last_message_at?: string
  created_by_user?: {
    name: string
    email: string
  }
}

export default function TeamChatPage() {
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedType, setSelectedType] = useState<string>('all')
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    fetchChannels()
  }, [selectedType])

  async function fetchChannels() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (selectedType !== 'all') {
        params.append('type', selectedType)
      }

      const response = await fetch(`/api/v1/team-chat/channels?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch channels')
      const data = await response.json()
      setChannels(data.channels || [])
    } catch (error: any) {
      console.error('Error fetching channels:', error)
    } finally {
      setLoading(false)
    }
  }

  const channelTypes = [
    { value: 'all', label: 'All Channels' },
    { value: 'public', label: 'Public' },
    { value: 'private', label: 'Private' },
    { value: 'topic', label: 'Topics' },
  ]

  const getChannelTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      public: 'bg-blue-500/10 text-blue-300',
      private: 'bg-purple-500/10 text-purple-300',
      topic: 'bg-green-500/10 text-green-300',
      customer: 'bg-orange-500/10 text-orange-300',
    }
    return colors[type] || 'bg-gray-500/10 text-gray-300'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Team Chat</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Internal team communication and collaboration
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="rounded-lg bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-sm font-medium text-tv-text-primary shadow-md"
        >
          + New Channel
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {channelTypes.map((type) => (
          <button
            key={type.value}
            onClick={() => setSelectedType(type.value)}
            className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedType === type.value
                ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
            }`}
          >
            {type.label}
          </button>
        ))}
      </div>

      {/* Channels List */}
      {loading ? (
        <div className="text-center py-8 text-sm text-tv-text-secondary">Loading channels...</div>
      ) : channels.length === 0 ? (
        <div className="text-center py-8 text-sm text-tv-text-secondary">No channels found</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {channels.map((channel) => (
            <Link
              key={channel.channel_id}
              href={`/team-chat/${channel.channel_id}`}
              className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft hover:bg-tv-bg-primary transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="text-sm font-semibold text-tv-text-primary">{channel.channel_name}</h3>
                <span className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold ${getChannelTypeColor(channel.channel_type)}`}>
                  {channel.channel_type}
                </span>
              </div>
              {channel.channel_description && (
                <p className="text-xs text-tv-text-secondary mb-3 line-clamp-2">
                  {channel.channel_description}
                </p>
              )}
              <div className="flex items-center gap-4 text-xs text-tv-text-secondary">
                <span>{channel.member_count} members</span>
                <span>{channel.message_count} messages</span>
                {channel.last_message_at && (
                  <span>
                    {new Date(channel.last_message_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Channel Modal - TODO: Implement */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-tv-text-primary mb-4">Create Channel</h2>
            <p className="text-sm text-tv-text-secondary mb-4">
              Channel creation form will be implemented here
            </p>
            <button
              onClick={() => setShowCreateModal(false)}
              className="rounded-lg bg-tv-accent-primary px-4 py-2 text-sm font-medium text-tv-text-primary"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

