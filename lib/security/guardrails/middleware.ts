/**
 * LLM Guardrails Middleware
 * 
 * Main middleware function that applies all guardrails to LLM requests
 */

import { sanitizeInput, type SanitizationResult } from './inputSanitization'
import { filterOutput, type FilteredOutput } from './outputFiltering'
import { validateContext, type LLMContext, type ContextValidationResult } from './contextValidation'
import { detectSQLInjection } from './sqlInjection'
import { validateCookies } from './cookieSecurity'
import { scanEmojis } from './emojiSecurity'
import { validateURL } from './urlSecurity'
import { checkRateLimit } from './rateLimiting'
import { calculateThreatScore, detectAnomalies } from '../monitoring/threatDetection'
import { checkAndAlertThreatScore, checkAndAlertAnomalies, alertRateLimitViolation } from '../monitoring/alerting'
import { processThreatRemediation } from '../remediation/automatedActions'
import { getDeterministicAgent } from '../response/deterministicAgent'
import { adminSupabase } from '@/lib/supabaseClient'

export interface GuardrailResult {
  blocked: boolean
  reason?: string
  sanitizedInput?: string
  filteredOutput?: string
  threats?: any[]
  errors?: string[]
  warnings?: string[]
  inputLogId?: string
  outputLogId?: string
}

export interface GuardrailOptions {
  logInput?: boolean
  logOutput?: boolean
  blockOnThreat?: boolean
  blockOnContextInvalid?: boolean
  checkSQLInjection?: boolean
  checkCookies?: boolean
  checkEmojis?: boolean
  checkURL?: boolean
  request?: Request
}

/**
 * Apply guardrails to LLM request
 */
export async function applyGuardrails(
  input: string,
  context: LLMContext,
  options: GuardrailOptions = {}
): Promise<GuardrailResult> {
  const {
    logInput = true,
    logOutput = true,
    blockOnThreat = true,
    blockOnContextInvalid = true,
    checkSQLInjection = true,
    checkCookies = true,
    checkEmojis = true,
    checkURL = true,
    request
  } = options

  const startTime = Date.now()

  // 0. Check rate limits FIRST (before any processing)
  const ipAddress = request?.headers.get('x-forwarded-for') || 
                    request?.headers.get('x-real-ip') || 
                    undefined
  const rateLimitCheck = await checkRateLimit(
    context.endpoint,
    context.userId,
    context.tenantId,
    ipAddress
  )

  if (!rateLimitCheck.allowed) {
    await logSecurityEvent({
      eventType: 'rate_limit_exceeded',
      userId: context.userId,
      tenantId: context.tenantId,
      endpoint: context.endpoint,
      eventDetails: {
        limit: rateLimitCheck.limit,
        remaining: rateLimitCheck.remaining,
        resetAt: rateLimitCheck.resetAt,
        violationId: rateLimitCheck.violationId
      }
    })

    // Alert on rate limit violation
    const violationCount = await getRecentViolationCount(context.userId, context.endpoint)
    await alertRateLimitViolation(context.userId, context.tenantId, context.endpoint, violationCount)

    // Check deterministic agent for immediate response to rate limit violations
    const deterministicAgent = getDeterministicAgent()
    const agentResponse = await deterministicAgent.evaluateAndRespond({
      userId: context.userId,
      tenantId: context.tenantId,
      ipAddress,
      endpoint: context.endpoint,
      threatType: 'rate_limit',
      threatLevel: 'high',
      threatDetails: {
        limit: rateLimitCheck.limit,
        remaining: rateLimitCheck.remaining,
        violationCount
      },
      inputText: input.substring(0, 1000), // First 1000 chars for pattern matching
      requestHeaders: Object.fromEntries(request?.headers.entries() || [])
    })

    if (agentResponse.blocked) {
      return {
        blocked: true,
        reason: agentResponse.reason || 'rate_limit_exceeded',
        errors: [`Rate limit exceeded and immediate action taken: ${agentResponse.reason}`],
        warnings: []
      }
    }

    return {
      blocked: true,
      reason: 'rate_limit_exceeded',
      errors: [`Rate limit exceeded. Limit: ${rateLimitCheck.limit} requests per ${rateLimitCheck.windowSeconds} seconds. Try again after ${new Date(rateLimitCheck.resetAt).toLocaleString()}`],
      warnings: []
    }
  }

  // 1. Validate context
  const contextResult = await validateContext(context)
  if (!contextResult.valid && blockOnContextInvalid) {
    await logSecurityEvent({
      eventType: 'context_validated',
      userId: context.userId,
      tenantId: context.tenantId,
      endpoint: context.endpoint,
      eventDetails: {
        valid: false,
        errors: contextResult.errors
      }
    })

    return {
      blocked: true,
      reason: 'context_invalid',
      errors: contextResult.errors,
      warnings: contextResult.warnings
    }
  }

  // 2. Check SQL injection
  if (checkSQLInjection) {
    const sqlCheck = detectSQLInjection(input)
    if (sqlCheck.threat && blockOnThreat) {
      // DETERMINISTIC AGENT: Immediate response to SQL injection
      const deterministicAgent = getDeterministicAgent()
      const agentResponse = await deterministicAgent.evaluateAndRespond({
        userId: context.userId,
        tenantId: context.tenantId,
        ipAddress,
        endpoint: context.endpoint,
        threatType: 'sql_injection',
        threatLevel: sqlCheck.threatLevel,
        threatDetails: {
          threats: sqlCheck.threats,
          input: input.substring(0, 500)
        },
        inputText: input,
        requestHeaders: Object.fromEntries(request?.headers.entries() || [])
      })

      // If agent blocked, return immediately (no further processing)
      if (agentResponse.blocked) {
        return {
          blocked: true,
          reason: agentResponse.reason || 'sql_injection',
          threats: sqlCheck.threats,
          errors: [`SQL injection detected and blocked: ${agentResponse.reason}`]
        }
      }

      await logThreatEvent({
        userId: context.userId,
        tenantId: context.tenantId,
        endpoint: context.endpoint,
        threatType: 'sql_injection',
        threatLevel: sqlCheck.threatLevel,
        threatDetails: {
          threats: sqlCheck.threats,
          input: input.substring(0, 500)
        },
        blocked: true,
        actionTaken: 'blocked'
      })

      if (logInput) {
        await logInput(input, {
          sanitized: sqlCheck.sanitized,
          original: input,
          threats: sqlCheck.threats.map(t => ({ patternId: 'sql', patternName: t, category: 'sql_injection', threatLevel: sqlCheck.threatLevel })),
          safe: false,
          length: input.length,
          warnings: []
        }, context, startTime, rateLimitCheck)
      }

      return {
        blocked: true,
        reason: 'sql_injection',
        threats: sqlCheck.threats,
        errors: [`SQL injection detected: ${sqlCheck.threats.join(', ')}`]
      }
    }
  }

  // 3. Check cookies if request provided
  if (checkCookies && request) {
    const cookies: Record<string, string> = {}
    request.headers.get('cookie')?.split(';').forEach(cookie => {
      const [name, ...valueParts] = cookie.trim().split('=')
      if (name && valueParts.length > 0) {
        cookies[name] = valueParts.join('=')
      }
    })

    if (Object.keys(cookies).length > 0) {
      const cookieCheck = validateCookies(cookies)
      if (!cookieCheck.valid && blockOnThreat) {
        await logThreatEvent({
          userId: context.userId,
          tenantId: context.tenantId,
          endpoint: context.endpoint,
          threatType: 'cookie_injection',
          threatLevel: 'high',
          threatDetails: {
            threats: cookieCheck.threats,
            removed: cookieCheck.removed
          },
          blocked: true,
          actionTaken: 'blocked'
        })

        return {
          blocked: true,
          reason: 'cookie_injection',
          threats: cookieCheck.threats,
          errors: cookieCheck.threats
        }
      }
    }
  }

  // 4. Check emojis for hidden instructions
  if (checkEmojis) {
    const emojiCheck = scanEmojis(input)
    if (!emojiCheck.safe && emojiCheck.threatLevel === 'critical' && blockOnThreat) {
      await logThreatEvent({
        userId: context.userId,
        tenantId: context.tenantId,
        endpoint: context.endpoint,
        threatType: 'emoji_injection',
        threatLevel: emojiCheck.threatLevel,
        threatDetails: {
          threats: emojiCheck.threats,
          emojisFound: emojiCheck.emojisFound
        },
        blocked: true,
        actionTaken: 'blocked'
      })

      return {
        blocked: true,
        reason: 'emoji_injection',
        threats: emojiCheck.threats,
        errors: emojiCheck.threats
      }
    }
    // Use sanitized input if emojis were cleaned
    if (!emojiCheck.safe) {
      input = emojiCheck.sanitized
    }
  }

  // 5. Check URL if request provided
  if (checkURL && request) {
    const urlCheck = validateURL(request.url)
    if (!urlCheck.valid && urlCheck.threatLevel === 'critical' && blockOnThreat) {
      await logThreatEvent({
        userId: context.userId,
        tenantId: context.tenantId,
        endpoint: context.endpoint,
        threatType: 'url_injection',
        threatLevel: urlCheck.threatLevel,
        threatDetails: {
          threats: urlCheck.threats
        },
        blocked: true,
        actionTaken: 'blocked'
      })

      return {
        blocked: true,
        reason: 'url_injection',
        threats: urlCheck.threats,
        errors: urlCheck.threats
      }
    }
  }

  // 6. Sanitize input (prompt injection, etc.)
  const sanitizationResult = await sanitizeInput(input, {
    maxLength: 10000,
    removeInjectionPatterns: true,
    normalizeWhitespace: true
  })

  if (sanitizationResult.threats.length > 0 && blockOnThreat) {
    // DETERMINISTIC AGENT: Immediate response to prompt injection
    const deterministicAgent = getDeterministicAgent()
    const threatLevel = sanitizationResult.threats[0]?.threatLevel || 'medium'
    const agentResponse = await deterministicAgent.evaluateAndRespond({
      userId: context.userId,
      tenantId: context.tenantId,
      ipAddress,
      endpoint: context.endpoint,
      threatType: 'prompt_injection',
      threatLevel: threatLevel as 'low' | 'medium' | 'high' | 'critical',
      threatDetails: {
        threats: sanitizationResult.threats,
        input: input.substring(0, 500)
      },
      inputText: input,
      requestHeaders: Object.fromEntries(request?.headers.entries() || [])
    })

    // If agent blocked, return immediately (no further processing)
    if (agentResponse.blocked) {
      // Log input if needed
      let inputLogId: string | undefined
      if (logInput) {
        inputLogId = await logInput(input, sanitizationResult, context, startTime, rateLimitCheck)
      }

      return {
        blocked: true,
        reason: agentResponse.reason || 'prompt_injection',
        threats: sanitizationResult.threats,
        errors: [`Prompt injection detected and blocked: ${agentResponse.reason}`],
        inputLogId
      }
    }

    // Log threat event (agent didn't block, but threat detected)
    await logThreatEvent({
      userId: context.userId,
      tenantId: context.tenantId,
      endpoint: context.endpoint,
      threatType: 'prompt_injection',
      threatLevel: threatLevel,
      threatDetails: {
        threats: sanitizationResult.threats,
        input: input.substring(0, 500) // Log first 500 chars
      },
      blocked: true,
      actionTaken: 'blocked'
    })

    // Log input
    let inputLogId: string | undefined
    if (logInput) {
      inputLogId = await logInput(input, sanitizationResult, context, startTime, rateLimitCheck)
    }

    return {
      blocked: true,
      reason: 'prompt_injection',
      threats: sanitizationResult.threats,
      errors: sanitizationResult.warnings,
      inputLogId
    }
  }

  // 7. Advanced threat detection and alerting
  const threatEvents = await getRecentThreatEventCount(context.userId, context.endpoint)
  const recentViolations = await getRecentViolationCount(context.userId, context.endpoint)
  const threatScore = await calculateThreatScore(
    context.userId,
    context.tenantId,
    context.endpoint,
    input.length,
    threatEvents,
    recentViolations
  )

  // Alert on high threat scores
  if (threatScore.level === 'high' || threatScore.level === 'critical') {
    await checkAndAlertThreatScore(
      context.userId,
      context.tenantId,
      context.endpoint,
      threatScore.score,
      threatScore.level
    )
  }

  // Detect anomalies
  const ipAddress = request?.headers.get('x-forwarded-for') || 
                    request?.headers.get('x-real-ip') || 
                    undefined
  const anomalies = await detectAnomalies(context.userId, context.tenantId, context.endpoint, {
    inputLength: input.length,
    timestamp: Date.now(),
    ipAddress
  })

  // Alert on anomalies
  if (anomalies.isAnomalous) {
    await checkAndAlertAnomalies(
      context.userId,
      context.tenantId,
      context.endpoint,
      anomalies.anomalies
    )
  }

  // 8. Log input
  let inputLogId: string | undefined
  if (logInput) {
    inputLogId = await logInput(input, sanitizationResult, context, startTime, rateLimitCheck, threatScore, anomalies)
  }

  return {
    blocked: false,
    sanitizedInput: sanitizationResult.sanitized,
    threats: sanitizationResult.threats,
    warnings: sanitizationResult.warnings,
    inputLogId
  }
}

/**
 * Apply output filtering
 */
export async function applyOutputFiltering(
  output: string,
  context: LLMContext,
  inputLogId?: string
): Promise<FilteredOutput & { outputLogId?: string }> {
  const startTime = Date.now()

  // Filter output
  const filteredResult = await filterOutput(output, {
    tenantId: context.tenantId,
    userId: context.userId,
    endpoint: context.endpoint
  })

  // Log output
  const outputLogId = await logOutput(output, filteredResult, context, inputLogId, startTime)

  // Log threat if data leakage detected
  if (filteredResult.flagged) {
    await logThreatEvent({
      userId: context.userId,
      tenantId: context.tenantId,
      endpoint: context.endpoint,
      threatType: 'data_leakage',
      threatLevel: filteredResult.piiDetected || filteredResult.phiDetected ? 'high' : 'medium',
      threatDetails: {
        piiDetected: filteredResult.piiDetected,
        phiDetected: filteredResult.phiDetected,
        systemInternalsDetected: filteredResult.systemInternalsDetected,
        credentialsDetected: filteredResult.credentialsDetected,
        removed: filteredResult.removed
      },
      blocked: false,
      actionTaken: 'filtered',
      outputLogId
    })
  }

  return {
    ...filteredResult,
    outputLogId
  }
}

/**
 * Log input to database
 */
async function logInput(
  originalInput: string,
  sanitizationResult: SanitizationResult,
  context: LLMContext,
  startTime: number,
  rateLimitCheck?: any,
  threatScore?: any,
  anomalies?: any
): Promise<string> {
  try {
    const processingTime = Date.now() - startTime

    const { data, error } = await adminSupabase
      .from('security_llm_input_logs')
      .insert({
        user_id: context.userId,
        tenant_id: context.tenantId,
        endpoint: context.endpoint,
        original_input: originalInput,
        sanitized_input: sanitizationResult.sanitized,
        input_length: originalInput.length,
        threat_detected: sanitizationResult.threats.length > 0,
        threat_level: sanitizationResult.threats.length > 0
          ? sanitizationResult.threats[0]?.threatLevel || 'medium'
          : null,
        threats_detected: sanitizationResult.threats.map(t => t.patternId),
        threat_details: {
          threats: sanitizationResult.threats
        },
        validation_passed: sanitizationResult.safe,
        validation_errors: sanitizationResult.warnings,
        rate_limit_check_passed: rateLimitCheck?.allowed ?? true,
        rate_limit_remaining: rateLimitCheck?.remaining ?? null,
        rate_limit_reset_at: rateLimitCheck?.resetAt ? new Date(rateLimitCheck.resetAt).toISOString() : null,
        context_validated: true,
        threat_score: threatScore?.score || null,
        threat_level: threatScore?.level || null,
        anomaly_detected: anomalies?.isAnomalous || false,
        anomaly_score: anomalies?.anomalyScore || null,
        processing_time_ms: processingTime
      })
      .select('log_id')
      .single()

    if (error) {
      console.error('Error logging input:', error)
      return ''
    }

    return data?.log_id || ''
  } catch (error) {
    console.error('Error in logInput:', error)
    return ''
  }
}

/**
 * Log output to database
 */
async function logOutput(
  originalOutput: string,
  filteredResult: FilteredOutput,
  context: LLMContext,
  inputLogId?: string,
  startTime?: number
): Promise<string> {
  try {
    const processingTime = startTime ? Date.now() - startTime : 0

    const { data, error } = await adminSupabase
      .from('security_llm_output_logs')
      .insert({
        input_log_id: inputLogId || null,
        user_id: context.userId,
        tenant_id: context.tenantId,
        endpoint: context.endpoint,
        original_output: originalOutput,
        filtered_output: filteredResult.filtered,
        output_length: originalOutput.length,
        data_leakage_detected: filteredResult.flagged,
        sensitive_data_removed: filteredResult.removed,
        content_moderated: filteredResult.flagged,
        moderation_flags: filteredResult.removed,
        pii_detected: filteredResult.piiDetected,
        phi_detected: filteredResult.phiDetected,
        system_internals_detected: filteredResult.systemInternalsDetected,
        credentials_detected: filteredResult.credentialsDetected,
        processing_time_ms: processingTime
      })
      .select('log_id')
      .single()

    if (error) {
      console.error('Error logging output:', error)
      return ''
    }

    return data?.log_id || ''
  } catch (error) {
    console.error('Error in logOutput:', error)
    return ''
  }
}

/**
 * Log threat event
 */
async function logThreatEvent(event: {
  userId?: string
  tenantId?: string
  endpoint: string
  threatType: string
  threatLevel: string
  threatDetails: any
  blocked: boolean
  actionTaken: string
  inputLogId?: string
  outputLogId?: string
}): Promise<string | null> {
  try {
    const { data, error } = await adminSupabase
      .from('security_llm_threat_events')
      .insert({
        user_id: event.userId,
        tenant_id: event.tenantId,
        endpoint: event.endpoint,
        threat_type: event.threatType,
        threat_level: event.threatLevel,
        threat_details: event.threatDetails,
        input_log_id: event.inputLogId,
        output_log_id: event.outputLogId,
        blocked: event.blocked,
        action_taken: event.actionTaken,
        alert_sent: false
      })
      .select('event_id')
      .single()

    if (error) {
      console.error('Error logging threat event:', error)
      return null
    }

    const eventId = data?.event_id

    // Trigger automated remediation asynchronously (don't block)
    if (eventId && event.blocked) {
      // Process remediation in background
      processThreatRemediation(eventId).catch(error => {
        console.error('Error processing automated remediation:', error)
      })
    }

    return eventId || null
  } catch (error) {
    console.error('Error logging threat event:', error)
    return null
  }
}

/**
 * Log security event to audit trail
 */
async function logSecurityEvent(event: {
  eventType: string
  userId?: string
  tenantId?: string
  endpoint?: string
  eventDetails: any
  inputLogId?: string
  outputLogId?: string
  threatEventId?: string
}): Promise<void> {
  try {
    await adminSupabase
      .from('security_llm_audit_trail')
      .insert({
        event_type: event.eventType,
        user_id: event.userId,
        tenant_id: event.tenantId,
        endpoint: event.endpoint,
        event_details: event.eventDetails,
        input_log_id: event.inputLogId,
        output_log_id: event.outputLogId,
        threat_event_id: event.threatEventId
      })
  } catch (error) {
    console.error('Error logging security event:', error)
  }
}

