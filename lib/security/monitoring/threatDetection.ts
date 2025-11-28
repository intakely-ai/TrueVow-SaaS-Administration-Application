/**
 * Advanced Threat Detection
 * 
 * Deterministic threat detection and anomaly detection
 * NOT LLM-powered - Pattern-based and statistical analysis
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface ThreatScore {
  score: number // 0-100
  level: 'low' | 'medium' | 'high' | 'critical'
  factors: Array<{
    factor: string
    weight: number
    value: number
  }>
  anomalies: string[]
}

export interface AnomalyDetection {
  isAnomalous: boolean
  anomalyScore: number
  anomalies: Array<{
    type: string
    severity: 'low' | 'medium' | 'high'
    description: string
  }>
}

/**
 * Calculate threat score for a request
 */
export async function calculateThreatScore(
  userId: string,
  tenantId: string,
  endpoint: string,
  inputLength: number,
  threatEvents: number,
  recentViolations: number
): Promise<ThreatScore> {
  try {
    const factors: Array<{ factor: string; weight: number; value: number }> = []
    let totalScore = 0

    // Factor 1: Recent threat events (weight: 30%)
    const threatWeight = 0.3
    const threatValue = Math.min(100, (threatEvents / 10) * 100) // 10 events = 100%
    factors.push({ factor: 'recent_threat_events', weight: threatWeight, value: threatValue })
    totalScore += threatValue * threatWeight

    // Factor 2: Rate limit violations (weight: 25%)
    const violationWeight = 0.25
    const violationValue = Math.min(100, (recentViolations / 5) * 100) // 5 violations = 100%
    factors.push({ factor: 'rate_limit_violations', weight: violationWeight, value: violationValue })
    totalScore += violationValue * violationWeight

    // Factor 3: Unusual input length (weight: 15%)
    const lengthWeight = 0.15
    const avgLength = await getAverageInputLength(userId, endpoint)
    const lengthDeviation = avgLength > 0 
      ? Math.abs(inputLength - avgLength) / avgLength 
      : 0
    const lengthValue = Math.min(100, lengthDeviation * 100)
    factors.push({ factor: 'input_length_deviation', weight: lengthWeight, value: lengthValue })
    totalScore += lengthValue * lengthWeight

    // Factor 4: Request frequency (weight: 15%)
    const frequencyWeight = 0.15
    const requestFrequency = await getRequestFrequency(userId, endpoint)
    const frequencyValue = requestFrequency > 10 ? 100 : (requestFrequency / 10) * 100
    factors.push({ factor: 'request_frequency', weight: frequencyWeight, value: frequencyValue })
    totalScore += frequencyValue * frequencyWeight

    // Factor 5: Endpoint access pattern (weight: 15%)
    const patternWeight = 0.15
    const patternDeviation = await getEndpointPatternDeviation(userId, endpoint)
    const patternValue = patternDeviation * 100
    factors.push({ factor: 'endpoint_pattern_deviation', weight: patternWeight, value: patternValue })
    totalScore += patternValue * patternWeight

    // Determine threat level
    let level: 'low' | 'medium' | 'high' | 'critical'
    if (totalScore >= 80) {
      level = 'critical'
    } else if (totalScore >= 60) {
      level = 'high'
    } else if (totalScore >= 40) {
      level = 'medium'
    } else {
      level = 'low'
    }

    return {
      score: Math.min(100, totalScore),
      level,
      factors,
      anomalies: []
    }
  } catch (error) {
    console.error('[Threat Detection] Error calculating threat score:', error)
    return {
      score: 0,
      level: 'low',
      factors: [],
      anomalies: []
    }
  }
}

/**
 * Detect anomalies in user behavior
 */
export async function detectAnomalies(
  userId: string,
  tenantId: string,
  endpoint: string,
  currentRequest: {
    inputLength: number
    timestamp: number
    ipAddress?: string
  }
): Promise<AnomalyDetection> {
  try {
    const anomalies: Array<{ type: string; severity: 'low' | 'medium' | 'high'; description: string }> = []
    let anomalyScore = 0

    // Check 1: Unusual request time
    const hour = new Date(currentRequest.timestamp).getHours()
    const usualHours = await getUsualRequestHours(userId)
    if (usualHours.length > 0 && !usualHours.includes(hour)) {
      anomalies.push({
        type: 'unusual_request_time',
        severity: 'low',
        description: `Request at unusual hour: ${hour}:00`
      })
      anomalyScore += 10
    }

    // Check 2: Unusual input length
    const avgLength = await getAverageInputLength(userId, endpoint)
    if (avgLength > 0) {
      const deviation = Math.abs(currentRequest.inputLength - avgLength) / avgLength
      if (deviation > 2) { // 200% deviation
        anomalies.push({
          type: 'unusual_input_length',
          severity: deviation > 5 ? 'high' : 'medium',
          description: `Input length ${deviation.toFixed(1)}x average`
        })
        anomalyScore += deviation > 5 ? 30 : 15
      }
    }

    // Check 3: Rapid request rate
    const recentRequests = await getRecentRequestCount(userId, endpoint, 60) // Last 60 seconds
    if (recentRequests > 20) {
      anomalies.push({
        type: 'rapid_request_rate',
        severity: 'high',
        description: `${recentRequests} requests in last 60 seconds`
      })
      anomalyScore += 25
    }

    // Check 4: IP address change
    if (currentRequest.ipAddress) {
      const usualIPs = await getUsualIPAddresses(userId)
      if (usualIPs.length > 0 && !usualIPs.includes(currentRequest.ipAddress)) {
        anomalies.push({
          type: 'ip_address_change',
          severity: 'medium',
          description: `Request from new IP: ${currentRequest.ipAddress}`
        })
        anomalyScore += 15
      }
    }

    // Check 5: Endpoint access pattern
    const endpointPattern = await getEndpointAccessPattern(userId)
    const isUnusualEndpoint = !endpointPattern.includes(endpoint)
    if (isUnusualEndpoint && endpointPattern.length > 3) {
      anomalies.push({
        type: 'unusual_endpoint_access',
        severity: 'low',
        description: `Accessing endpoint not in usual pattern: ${endpoint}`
      })
      anomalyScore += 10
    }

    return {
      isAnomalous: anomalyScore > 30,
      anomalyScore: Math.min(100, anomalyScore),
      anomalies
    }
  } catch (error) {
    console.error('[Threat Detection] Error detecting anomalies:', error)
    return {
      isAnomalous: false,
      anomalyScore: 0,
      anomalies: []
    }
  }
}

/**
 * Helper functions for statistical analysis
 */
async function getAverageInputLength(userId: string, endpoint: string): Promise<number> {
  const { data } = await adminSupabase
    .from('security_llm_input_logs')
    .select('input_length')
    .eq('user_id', userId)
    .eq('endpoint', endpoint)
    .order('created_at', { ascending: false })
    .limit(100)

  if (!data || data.length === 0) return 0

  const sum = data.reduce((acc, log) => acc + (log.input_length || 0), 0)
  return sum / data.length
}

async function getRequestFrequency(userId: string, endpoint: string): Promise<number> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  const { count } = await adminSupabase
    .from('security_llm_input_logs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('endpoint', endpoint)
    .gte('created_at', oneHourAgo.toISOString())

  return count || 0
}

async function getEndpointPatternDeviation(userId: string, endpoint: string): Promise<number> {
  const { data } = await adminSupabase
    .from('security_llm_input_logs')
    .select('endpoint')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (!data || data.length === 0) return 0

  const endpointCounts = data.reduce((acc, log) => {
    acc[log.endpoint] = (acc[log.endpoint] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const total = data.length
  const currentEndpointCount = endpointCounts[endpoint] || 0
  const expectedFrequency = 1 / Object.keys(endpointCounts).length

  return Math.abs((currentEndpointCount / total) - expectedFrequency)
}

async function getUsualRequestHours(userId: string): Promise<number[]> {
  const { data } = await adminSupabase
    .from('security_llm_input_logs')
    .select('created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100)

  if (!data || data.length === 0) return []

  const hours = data.map(log => new Date(log.created_at).getHours())
  const hourCounts = hours.reduce((acc, hour) => {
    acc[hour] = (acc[hour] || 0) + 1
    return acc
  }, {} as Record<number, number>)

  // Return hours that appear in >20% of requests
  const threshold = data.length * 0.2
  return Object.entries(hourCounts)
    .filter(([_, count]) => count > threshold)
    .map(([hour]) => parseInt(hour))
}

async function getRecentRequestCount(userId: string, endpoint: string, seconds: number): Promise<number> {
  const since = new Date(Date.now() - seconds * 1000)
  const { count } = await adminSupabase
    .from('security_llm_input_logs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('endpoint', endpoint)
    .gte('created_at', since.toISOString())

  return count || 0
}

async function getUsualIPAddresses(userId: string): Promise<string[]> {
  const { data } = await adminSupabase
    .from('security_llm_input_logs')
    .select('ip_address')
    .eq('user_id', userId)
    .not('ip_address', 'is', null)
    .order('created_at', { ascending: false })
    .limit(100)

  if (!data || data.length === 0) return []

  const ipCounts = data.reduce((acc, log) => {
    if (log.ip_address) {
      acc[log.ip_address] = (acc[log.ip_address] || 0) + 1
    }
    return acc
  }, {} as Record<string, number>)

  // Return IPs that appear in >30% of requests
  const threshold = data.length * 0.3
  return Object.entries(ipCounts)
    .filter(([_, count]) => count > threshold)
    .map(([ip]) => ip)
}

async function getEndpointAccessPattern(userId: string): Promise<string[]> {
  const { data } = await adminSupabase
    .from('security_llm_input_logs')
    .select('endpoint')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)

  if (!data || data.length === 0) return []

  // Return unique endpoints in order of frequency
  const endpointCounts = data.reduce((acc, log) => {
    acc[log.endpoint] = (acc[log.endpoint] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return Object.entries(endpointCounts)
    .sort(([_, a], [__, b]) => b - a)
    .map(([endpoint]) => endpoint)
}

