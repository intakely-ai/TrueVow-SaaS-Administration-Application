/**
 * React Hook for Real-time Security Monitoring
 */

import { useEffect, useState, useCallback } from 'react'
import { adminSupabase } from '@/lib/supabaseClient'
import type { ThreatUpdate } from '@/lib/security/monitoring/realtimeMonitor'

interface ThreatEvent {
  eventId: string
  threatType: string
  threatLevel: string
  endpoint: string
  blocked: boolean
  createdAt: string
  tenantId?: string
  userId?: string
}

interface RateLimitViolation {
  violationId: string
  endpoint: string
  limitType: string
  limitValue: number
  actualValue: number
  blocked: boolean
  createdAt: string
}

interface SecurityStats {
  totalThreats: number
  blockedThreats: number
  rateLimitViolations: number
  highThreatScore: number
}

export function useSecurityMonitoring(autoConnect: boolean = true) {
  const [threatEvents, setThreatEvents] = useState<ThreatEvent[]>([])
  const [violations, setViolations] = useState<RateLimitViolation[]>([])
  const [stats, setStats] = useState<SecurityStats>({
    totalThreats: 0,
    blockedThreats: 0,
    rateLimitViolations: 0,
    highThreatScore: 0
  })
  const [isConnected, setIsConnected] = useState(false)

  // Load initial data
  useEffect(() => {
    if (!autoConnect) return

    loadInitialData()

    // Set up real-time subscription
    const channel = adminSupabase
      .channel('security-monitoring')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'security_llm_threat_events'
        },
        (payload) => {
          const threat = payload.new as any
          setThreatEvents(prev => [{
            eventId: threat.event_id,
            threatType: threat.threat_type,
            threatLevel: threat.threat_level,
            endpoint: threat.endpoint,
            blocked: threat.blocked,
            createdAt: threat.created_at,
            tenantId: threat.tenant_id,
            userId: threat.user_id
          }, ...prev].slice(0, 100)) // Keep last 100

          // Update stats
          setStats(prev => ({
            ...prev,
            totalThreats: prev.totalThreats + 1,
            blockedThreats: prev.blockedThreats + (threat.blocked ? 1 : 0)
          }))
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'security_llm_rate_limit_violations'
        },
        (payload) => {
          const violation = payload.new as any
          setViolations(prev => [{
            violationId: violation.violation_id,
            endpoint: violation.endpoint,
            limitType: violation.limit_type,
            limitValue: violation.limit_value,
            actualValue: violation.actual_value,
            blocked: violation.blocked,
            createdAt: violation.violation_timestamp
          }, ...prev].slice(0, 100)) // Keep last 100

          // Update stats
          setStats(prev => ({
            ...prev,
            rateLimitViolations: prev.rateLimitViolations + 1
          }))
        }
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED')
      })

    return () => {
      channel.unsubscribe()
    }
  }, [autoConnect])

  async function loadInitialData() {
    try {
      // Load recent threats
      const { data: threats } = await adminSupabase
        .from('security_llm_threat_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)

      if (threats) {
        setThreatEvents(threats.map(t => ({
          eventId: t.event_id,
          threatType: t.threat_type,
          threatLevel: t.threat_level,
          endpoint: t.endpoint,
          blocked: t.blocked,
          createdAt: t.created_at,
          tenantId: t.tenant_id,
          userId: t.user_id
        })))
      }

      // Load recent violations
      const { data: rateViolations } = await adminSupabase
        .from('security_llm_rate_limit_violations')
        .select('*')
        .order('violation_timestamp', { ascending: false })
        .limit(50)

      if (rateViolations) {
        setViolations(rateViolations.map(v => ({
          violationId: v.violation_id,
          endpoint: v.endpoint,
          limitType: v.limit_type,
          limitValue: v.limit_value,
          actualValue: v.actual_value,
          blocked: v.blocked,
          createdAt: v.violation_timestamp
        })))
      }

      // Load stats
      const statsRes = await fetch('/api/v1/security/stats')
      if (statsRes.ok) {
        const { stats: statsData } = await statsRes.json()
        setStats(statsData)
      }
    } catch (error) {
      console.error('Error loading security data:', error)
    }
  }

  const refresh = useCallback(() => {
    loadInitialData()
  }, [])

  return {
    threatEvents,
    violations,
    stats,
    isConnected,
    refresh
  }
}

