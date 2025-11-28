'use client'

import { useState, useEffect } from 'react'

interface SLAStatus {
  ticket_id: string
  priority: string
  response_target_minutes: number
  resolution_target_minutes: number
  response_time_minutes: number
  response_status: 'on_time' | 'at_risk' | 'breached'
  resolution_status: 'on_time' | 'at_risk' | 'breached' | 'pending'
  minutes_since_creation: number
}

interface SLAIndicatorProps {
  ticketId: string
  priority: string
  status: string
  compact?: boolean
}

export default function SLAIndicator({
  ticketId,
  priority,
  status,
  compact = false,
}: SLAIndicatorProps) {
  const [slaStatus, setSlaStatus] = useState<SLAStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSLA() {
      try {
        setLoading(true)
        const response = await fetch(`/api/v1/support/sla?ticket_id=${ticketId}`)
        if (!response.ok) return
        const data = await response.json()
        setSlaStatus(data.sla)
      } catch (error) {
        console.error('Error fetching SLA:', error)
      } finally {
        setLoading(false)
      }
    }

    if (ticketId) {
      fetchSLA()
      // Refresh every 30 seconds
      const interval = setInterval(fetchSLA, 30000)
      return () => clearInterval(interval)
    }
  }, [ticketId])

  if (loading || !slaStatus) {
    return (
      <div className="h-2 w-16 rounded-full bg-tv-bg-primary animate-pulse" />
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'on_time':
        return 'bg-emerald-500'
      case 'at_risk':
        return 'bg-yellow-500'
      case 'breached':
        return 'bg-red-500'
      default:
        return 'bg-tv-bg-primary'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'on_time':
        return 'On Time'
      case 'at_risk':
        return 'At Risk'
      case 'breached':
        return 'Breached'
      default:
        return 'Pending'
    }
  }

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  }

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <div
          className={`h-2 w-2 rounded-full ${getStatusColor(slaStatus.response_status)}`}
          title={`Response: ${getStatusText(slaStatus.response_status)} (${formatTime(slaStatus.response_time_minutes)} / ${formatTime(slaStatus.response_target_minutes)})`}
        />
        <span className="text-[10px] text-tv-text-secondary">
          {formatTime(slaStatus.response_time_minutes)}/{formatTime(slaStatus.response_target_minutes)}
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5">
        <div
          className={`h-2 w-2 rounded-full ${getStatusColor(slaStatus.response_status)}`}
        />
        <span className="text-[10px] font-medium text-tv-text-secondary">
          Response: {getStatusText(slaStatus.response_status)}
        </span>
      </div>
      <div className="text-[10px] text-tv-text-secondary">
        {formatTime(slaStatus.response_time_minutes)} / {formatTime(slaStatus.response_target_minutes)}
      </div>
      {status === 'resolved' || status === 'closed' ? (
        <div className="flex items-center gap-1.5">
          <div
            className={`h-2 w-2 rounded-full ${getStatusColor(slaStatus.resolution_status)}`}
          />
          <span className="text-[10px] font-medium text-tv-text-secondary">
            Resolution: {getStatusText(slaStatus.resolution_status)}
          </span>
        </div>
      ) : null}
    </div>
  )
}

