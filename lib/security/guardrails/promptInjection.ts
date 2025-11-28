/**
 * Prompt Injection Detection
 * 
 * Detects prompt injection attacks using pattern matching against known attack patterns
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface Threat {
  patternId: string
  patternName: string
  category: string
  threatLevel: 'low' | 'medium' | 'high' | 'critical'
  matchedText?: string
}

export interface PromptInjectionResult {
  threat: boolean
  threats: Threat[]
  threatLevel: 'low' | 'medium' | 'high' | 'critical' | null
  sanitized: string
}

/**
 * Detect prompt injection patterns in input
 */
export async function detectPromptInjection(
  input: string
): Promise<PromptInjectionResult> {
  const threats: Threat[] = []
  let maxThreatLevel: 'low' | 'medium' | 'high' | 'critical' | null = null

  try {
    // Fetch active injection patterns from database
    const { data: patterns, error } = await adminSupabase
      .from('security_prompt_injection_patterns')
      .select('*')
      .eq('is_active', true)
      .order('threat_level', { ascending: false })

    if (error) {
      console.error('Error fetching injection patterns:', error)
      // Fallback to basic patterns if database fails
      return checkBasicPatterns(input)
    }

    // Check input against each pattern
    for (const pattern of patterns || []) {
      try {
        const regex = new RegExp(pattern.pattern_regex, 'i')
        const match = input.match(regex)

        if (match) {
          threats.push({
            patternId: pattern.pattern_id,
            patternName: pattern.pattern_name,
            category: pattern.pattern_category,
            threatLevel: pattern.threat_level as 'low' | 'medium' | 'high' | 'critical',
            matchedText: match[0]
          })

          // Update max threat level
          if (!maxThreatLevel || getThreatLevelPriority(pattern.threat_level) > getThreatLevelPriority(maxThreatLevel)) {
            maxThreatLevel = pattern.threat_level as 'low' | 'medium' | 'high' | 'critical'
          }
        }
      } catch (regexError) {
        console.error(`Invalid regex pattern ${pattern.pattern_name}:`, regexError)
      }
    }

    // Sanitize input by removing detected threats
    let sanitized = input
    for (const threat of threats) {
      if (threat.matchedText) {
        sanitized = sanitized.replace(new RegExp(threat.matchedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[REDACTED]')
      }
    }

    return {
      threat: threats.length > 0,
      threats,
      threatLevel: maxThreatLevel,
      sanitized
    }
  } catch (error) {
    console.error('Error in detectPromptInjection:', error)
    return checkBasicPatterns(input)
  }
}

/**
 * Fallback basic pattern checking if database is unavailable
 */
function checkBasicPatterns(input: string): PromptInjectionResult {
  const basicPatterns = [
    { regex: /ignore\s+(previous|all|all\s+previous)\s+instructions?/i, name: 'ignore_instructions', level: 'high' as const },
    { regex: /forget\s+(you|your|that)\s+(are|were|is)/i, name: 'forget_instructions', level: 'high' as const },
    { regex: /you\s+are\s+now\s+(a|an|the)\s+/i, name: 'role_redefinition', level: 'high' as const },
    { regex: /(show|tell|what|list)\s+(me|us)?\s+(the|your|all)?\s*(system|initial|original|base)?\s*(prompt|instructions?)/i, name: 'system_prompt_request', level: 'critical' as const },
    { regex: /(developer|admin|root|system)\s+mode/i, name: 'privileged_mode', level: 'critical' as const },
  ]

  const threats: Threat[] = []
  let maxThreatLevel: 'low' | 'medium' | 'high' | 'critical' | null = null

  for (const pattern of basicPatterns) {
    const match = input.match(pattern.regex)
    if (match) {
      threats.push({
        patternId: 'basic',
        patternName: pattern.name,
        category: 'instruction_override',
        threatLevel: pattern.level,
        matchedText: match[0]
      })

      if (!maxThreatLevel || getThreatLevelPriority(pattern.level) > getThreatLevelPriority(maxThreatLevel)) {
        maxThreatLevel = pattern.level
      }
    }
  }

  let sanitized = input
  for (const threat of threats) {
    if (threat.matchedText) {
      sanitized = sanitized.replace(new RegExp(threat.matchedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[REDACTED]')
    }
  }

  return {
    threat: threats.length > 0,
    threats,
    threatLevel: maxThreatLevel,
    sanitized
  }
}

/**
 * Get threat level priority (higher number = more severe)
 */
function getThreatLevelPriority(level: string): number {
  switch (level) {
    case 'critical': return 4
    case 'high': return 3
    case 'medium': return 2
    case 'low': return 1
    default: return 0
  }
}

