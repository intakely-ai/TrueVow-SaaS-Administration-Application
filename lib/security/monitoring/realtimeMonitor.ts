/**
 * Real-time Threat Monitoring
 * 
 * Monitors security threats in real-time and broadcasts updates
 */

import { adminSupabase } from '@/lib/supabaseClient'
import { processThreatRemediation } from '../remediation/automatedActions'

export interface ThreatUpdate {
  type: 'new_threat' | 'threat_blocked' | 'violation' | 'remediation'
  data: any
  timestamp: string
}

/**
 * Monitor threats in real-time using Supabase Realtime
 */
export function startRealtimeThreatMonitoring(
  onThreatUpdate: (update: ThreatUpdate) => void
) {
  // Subscribe to threat events
  const threatChannel = adminSupabase
    .channel('security-threats')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'security_llm_threat_events'
      },
      async (payload) => {
        const threat = payload.new as any
        
        // Process automated remediation
        try {
          await processThreatRemediation(threat.event_id)
        } catch (error) {
          console.error('Error processing automated remediation:', error)
        }

        // Notify listeners
        onThreatUpdate({
          type: threat.blocked ? 'threat_blocked' : 'new_threat',
          data: threat,
          timestamp: new Date().toISOString()
        })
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
        onThreatUpdate({
          type: 'violation',
          data: violation,
          timestamp: new Date().toISOString()
        })
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'security_llm_remediation_actions'
      },
      (payload) => {
        const action = payload.new as any
        onThreatUpdate({
          type: 'remediation',
          data: action,
          timestamp: new Date().toISOString()
        })
      }
    )
    .subscribe()

  return () => {
    threatChannel.unsubscribe()
  }
}

/**
 * Get current threat statistics
 */
export async function getCurrentThreatStats() {
  const now = new Date()
  const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000)

  // Get threat counts
  const { count: totalThreats } = await adminSupabase
    .from('security_llm_threat_events')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', last24Hours.toISOString())

  const { count: blockedThreats } = await adminSupabase
    .from('security_llm_threat_events')
    .select('*', { count: 'exact', head: true })
    .eq('blocked', true)
    .gte('created_at', last24Hours.toISOString())

  // Get rate limit violations
  const { count: violations } = await adminSupabase
    .from('security_llm_rate_limit_violations')
    .select('*', { count: 'exact', head: true })
    .gte('violation_timestamp', last24Hours.toISOString())

  // Get high threat score count
  const { count: highThreatScore } = await adminSupabase
    .from('security_llm_input_logs')
    .select('*', { count: 'exact', head: true })
    .gte('threat_score', 60)
    .gte('created_at', last24Hours.toISOString())

  return {
    totalThreats: totalThreats || 0,
    blockedThreats: blockedThreats || 0,
    rateLimitViolations: violations || 0,
    highThreatScore: highThreatScore || 0
  }
}

