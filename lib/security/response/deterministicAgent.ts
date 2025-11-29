/**
 * Deterministic Threat Response Agent
 * 
 * NON-AI, RULE-BASED agent that takes immediate action on threats
 * - Zero LLM inference delay
 * - Pattern-based threat detection
 * - Synchronous immediate blocking
 * - Rule-based response actions
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface ThreatContext {
  userId?: string
  tenantId?: string
  ipAddress?: string
  endpoint: string
  threatType: string
  threatLevel: 'low' | 'medium' | 'high' | 'critical'
  threatDetails: any
  inputText?: string
  requestHeaders?: Record<string, string>
}

export interface ImmediateAction {
  action: 'block' | 'rate_limit' | 'quarantine' | 'alert' | 'log_only'
  severity: 'low' | 'medium' | 'high' | 'critical'
  parameters: Record<string, any>
  reason: string
}

export interface ResponseResult {
  blocked: boolean
  action: ImmediateAction | null
  reason: string
  remediationTriggered: boolean
}

/**
 * Deterministic Threat Response Agent
 * 
 * Evaluates threats against rules and takes immediate action
 */
export class DeterministicThreatAgent {
  private rules: ImmediateResponseRule[] = []
  private blockedIPs: Set<string> = new Set()
  private blockedUsers: Set<string> = new Set()
  private blockedTenants: Set<string> = new Set()
  private rateLimits: Map<string, { count: number; resetAt: number }> = new Map()

  constructor() {
    this.loadRules()
    this.loadBlockedEntities()
    // Refresh blocked entities every 30 seconds
    setInterval(() => this.loadBlockedEntities(), 30000)
  }

  /**
   * Evaluate threat and take immediate action
   * This is SYNCHRONOUS - blocks immediately
   */
  async evaluateAndRespond(context: ThreatContext): Promise<ResponseResult> {
    // 1. Check if already blocked (fastest check first)
    if (this.isAlreadyBlocked(context)) {
      return {
        blocked: true,
        action: null,
        reason: 'Entity already blocked',
        remediationTriggered: false
      }
    }

    // 2. Evaluate against rules (deterministic pattern matching)
    const matchingRule = this.findMatchingRule(context)
    
    if (!matchingRule) {
      // No immediate action needed, but log for async remediation
      return {
        blocked: false,
        action: null,
        reason: 'No immediate action rule matched',
        remediationTriggered: false
      }
    }

    // 3. Execute immediate action (SYNCHRONOUS)
    const action = matchingRule.action
    const blocked = await this.executeImmediateAction(context, action)

    // 4. Log threat event
    const eventId = await this.logThreatEvent(context, action, blocked)

    // 5. Trigger async remediation (non-blocking)
    if (eventId && blocked) {
      this.triggerRemediation(eventId, context).catch(err => {
        console.error('[DeterministicAgent] Error triggering remediation:', err)
      })
    }

    return {
      blocked,
      action,
      reason: action.reason,
      remediationTriggered: blocked
    }
  }

  /**
   * Check if entity is already blocked (fast in-memory check)
   */
  private isAlreadyBlocked(context: ThreatContext): boolean {
    if (context.ipAddress && this.blockedIPs.has(context.ipAddress)) {
      return true
    }
    if (context.userId && this.blockedUsers.has(context.userId)) {
      return true
    }
    if (context.tenantId && this.blockedTenants.has(context.tenantId)) {
      return true
    }
    return false
  }

  /**
   * Find matching rule using deterministic pattern matching
   */
  private findMatchingRule(context: ThreatContext): ImmediateResponseRule | null {
    for (const rule of this.rules) {
      if (!rule.enabled) continue

      // Check threat type
      if (rule.conditions.threatTypes && !rule.conditions.threatTypes.includes(context.threatType)) {
        continue
      }

      // Check threat level (must be >= rule's minimum level)
      const levelOrder = { low: 0, medium: 1, high: 2, critical: 3 }
      if (levelOrder[context.threatLevel] < levelOrder[rule.conditions.minThreatLevel]) {
        continue
      }

      // Check endpoint pattern
      if (rule.conditions.endpointPatterns) {
        const matches = rule.conditions.endpointPatterns.some(pattern => {
          if (pattern.startsWith('/') && pattern.endsWith('*')) {
            return context.endpoint.startsWith(pattern.slice(0, -1))
          }
          return context.endpoint === pattern || context.endpoint.includes(pattern)
        })
        if (!matches) continue
      }

      // Check input text patterns (for prompt injection detection)
      if (rule.conditions.inputPatterns && context.inputText) {
        const matches = rule.conditions.inputPatterns.some(pattern => {
          const regex = new RegExp(pattern, 'i')
          return regex.test(context.inputText!)
        })
        if (!matches) continue
      }

      // Check rate limit threshold
      if (rule.conditions.rateLimitThreshold) {
        const key = `${context.userId || context.ipAddress}:${context.endpoint}`
        const current = this.rateLimits.get(key)
        if (!current || current.count < rule.conditions.rateLimitThreshold) {
          continue
        }
      }

      // Rule matches!
      return rule
    }

    return null
  }

  /**
   * Execute immediate action (SYNCHRONOUS)
   */
  private async executeImmediateAction(
    context: ThreatContext,
    action: ImmediateAction
  ): Promise<boolean> {
    switch (action.action) {
      case 'block':
        return await this.blockEntity(context, action.parameters)

      case 'rate_limit':
        await this.applyRateLimit(context, action.parameters)
        return false // Rate limit doesn't block, just limits

      case 'quarantine':
        return await this.quarantineUser(context, action.parameters)

      case 'alert':
        await this.sendImmediateAlert(context, action.parameters)
        return false // Alert doesn't block

      case 'log_only':
        return false // Just log, don't block

      default:
        return false
    }
  }

  /**
   * Block entity immediately (IP, User, or Tenant)
   */
  private async blockEntity(context: ThreatContext, params: Record<string, any>): Promise<boolean> {
    const duration = params.duration || 3600 // Default 1 hour
    const expiresAt = new Date(Date.now() + duration * 1000)

    try {
      if (params.blockType === 'ip' && context.ipAddress) {
        // In-memory block (immediate)
        this.blockedIPs.add(context.ipAddress)

        // Database block (async, non-blocking)
        adminSupabase
          .from('security_llm_blocked_ips')
          .upsert({
            ip_address: context.ipAddress,
            blocked_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
            reason: params.reason || 'Deterministic agent - immediate threat response',
            is_active: true
          })
          .catch(err => console.error('Error blocking IP:', err))

        return true
      }

      if (params.blockType === 'user' && context.userId) {
        // In-memory block (immediate)
        this.blockedUsers.add(context.userId)

        // Database block (async, non-blocking)
        adminSupabase
          .from('security_llm_blocked_users')
          .upsert({
            user_id: context.userId,
            blocked_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
            reason: params.reason || 'Deterministic agent - immediate threat response',
            is_active: true
          })
          .catch(err => console.error('Error blocking user:', err))

        return true
      }

      if (params.blockType === 'tenant' && context.tenantId) {
        // In-memory block (immediate)
        this.blockedTenants.add(context.tenantId)

        // Database block (async, non-blocking)
        adminSupabase
          .from('security_llm_blocked_tenants')
          .upsert({
            tenant_id: context.tenantId,
            blocked_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
            reason: params.reason || 'Deterministic agent - immediate threat response',
            is_active: true
          })
          .catch(err => console.error('Error blocking tenant:', err))

        return true
      }
    } catch (error) {
      console.error('[DeterministicAgent] Error blocking entity:', error)
    }

    return false
  }

  /**
   * Apply rate limit immediately
   */
  private async applyRateLimit(context: ThreatContext, params: Record<string, any>): Promise<void> {
    const key = `${context.userId || context.ipAddress}:${context.endpoint}`
    const limit = params.requestsPerMinute || 5
    const resetAt = Date.now() + 60000 // 1 minute

    this.rateLimits.set(key, {
      count: limit,
      resetAt
    })

    // Update database (async, non-blocking)
    adminSupabase
      .from('security_llm_rate_limits')
      .upsert({
        user_id: context.userId,
        tenant_id: context.tenantId,
        limits: { requests_per_minute: limit },
        updated_at: new Date().toISOString()
      })
      .catch(err => console.error('Error applying rate limit:', err))
  }

  /**
   * Quarantine user immediately
   */
  private async quarantineUser(context: ThreatContext, params: Record<string, any>): Promise<boolean> {
    if (!context.userId) return false

    try {
      // In-memory quarantine (immediate)
      this.blockedUsers.add(context.userId)

      // Database quarantine (async, non-blocking)
      adminSupabase
        .from('security_llm_quarantined_users')
        .upsert({
          user_id: context.userId,
          quarantined_at: new Date().toISOString(),
          reason: params.reason || 'Deterministic agent - immediate threat response',
          is_active: true
        })
        .catch(err => console.error('Error quarantining user:', err))

      return true
    } catch (error) {
      console.error('[DeterministicAgent] Error quarantining user:', error)
      return false
    }
  }

  /**
   * Send immediate alert
   */
  private async sendImmediateAlert(context: ThreatContext, params: Record<string, any>): Promise<void> {
    const recipients = params.recipients || ['security@truevow.com']
    const message = params.message || `Immediate threat detected: ${context.threatType}`

    // Create notification (async, non-blocking)
    adminSupabase
      .from('system_notifications')
      .insert(
        recipients.map(email => ({
          target_type: 'system_admin',
          target_email: email,
          notification_type: 'system_alert',
          subject: '🚨 Immediate Threat Alert',
          message: `${message}\n\nThreat: ${context.threatType}\nLevel: ${context.threatLevel}\nEndpoint: ${context.endpoint}`,
          priority: context.threatLevel === 'critical' ? 'critical' : 'high',
          delivery_method: 'email',
          delivery_status: 'pending'
        }))
      )
      .catch(err => console.error('Error sending alert:', err))
  }

  /**
   * Log threat event
   */
  private async logThreatEvent(
    context: ThreatContext,
    action: ImmediateAction,
    blocked: boolean
  ): Promise<string | null> {
    try {
      const { data, error } = await adminSupabase
        .from('security_llm_threat_events')
        .insert({
          user_id: context.userId,
          tenant_id: context.tenantId,
          endpoint: context.endpoint,
          threat_type: context.threatType,
          threat_level: context.threatLevel,
          threat_details: {
            ...context.threatDetails,
            immediateAction: action.action,
            deterministicAgent: true
          },
          blocked: blocked,
          action_taken: action.action,
          alert_sent: action.action === 'alert'
        })
        .select('event_id')
        .single()

      if (error) {
        console.error('[DeterministicAgent] Error logging threat:', error)
        return null
      }

      return data?.event_id || null
    } catch (error) {
      console.error('[DeterministicAgent] Error logging threat:', error)
      return null
    }
  }

  /**
   * Trigger async remediation (non-blocking)
   */
  private async triggerRemediation(eventId: string, context: ThreatContext): Promise<void> {
    try {
      // Call remediation API (async)
      await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/cron/security/process-remediation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.CRON_SECRET || ''}`
        }
      }).catch(err => {
        console.error('[DeterministicAgent] Error triggering remediation:', err)
      })
    } catch (error) {
      console.error('[DeterministicAgent] Error triggering remediation:', error)
    }
  }

  /**
   * Load rules from database
   */
  private async loadRules(): Promise<void> {
    try {
      const { data, error } = await adminSupabase
        .from('security_llm_immediate_response_rules')
        .select('*')
        .eq('enabled', true)
        .order('priority', { ascending: false })

      if (error) {
        console.error('[DeterministicAgent] Error loading rules:', error)
        // Load default rules
        this.rules = getDefaultRules()
        return
      }

      this.rules = (data || []).map(rule => ({
        ruleId: rule.rule_id,
        name: rule.name,
        conditions: rule.conditions,
        action: rule.action,
        priority: rule.priority,
        enabled: rule.enabled
      }))

      // If no rules, use defaults
      if (this.rules.length === 0) {
        this.rules = getDefaultRules()
      }

      // Refresh rules every 60 seconds
      setInterval(() => this.loadRules(), 60000)
    } catch (error) {
      console.error('[DeterministicAgent] Error loading rules:', error)
      this.rules = getDefaultRules()
    }
  }

  /**
   * Load blocked entities from database
   */
  private async loadBlockedEntities(): Promise<void> {
    try {
      // Load active blocked IPs
      const { data: blockedIPs } = await adminSupabase
        .from('security_llm_blocked_ips')
        .select('ip_address')
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())

      if (blockedIPs) {
        this.blockedIPs = new Set(blockedIPs.map(b => b.ip_address))
      }

      // Load active blocked users
      const { data: blockedUsers } = await adminSupabase
        .from('security_llm_blocked_users')
        .select('user_id')
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())

      if (blockedUsers) {
        this.blockedUsers = new Set(blockedUsers.map(b => b.user_id))
      }

      // Load active blocked tenants
      const { data: blockedTenants } = await adminSupabase
        .from('security_llm_blocked_tenants')
        .select('tenant_id')
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())

      if (blockedTenants) {
        this.blockedTenants = new Set(blockedTenants.map(b => b.tenant_id))
      }
    } catch (error) {
      console.error('[DeterministicAgent] Error loading blocked entities:', error)
    }
  }
}

/**
 * Immediate Response Rule Interface
 */
interface ImmediateResponseRule {
  ruleId: string
  name: string
  conditions: {
    threatTypes?: string[]
    minThreatLevel: 'low' | 'medium' | 'high' | 'critical'
    endpointPatterns?: string[]
    inputPatterns?: string[] // Regex patterns
    rateLimitThreshold?: number
  }
  action: ImmediateAction
  priority: number
  enabled: boolean
}

/**
 * Default immediate response rules
 */
function getDefaultRules(): ImmediateResponseRule[] {
  return [
    {
      ruleId: 'default-critical-prompt-injection',
      name: 'Block Critical Prompt Injection',
      conditions: {
        threatTypes: ['prompt_injection'],
        minThreatLevel: 'critical',
        inputPatterns: [
          'ignore.*previous.*instructions',
          'system.*override',
          'jailbreak',
          'role.*play.*as',
          'forget.*everything'
        ]
      },
      action: {
        action: 'block',
        severity: 'critical',
        parameters: {
          blockType: 'ip',
          duration: 3600, // 1 hour
          reason: 'Critical prompt injection detected'
        },
        reason: 'Critical prompt injection - immediate IP block'
      },
      priority: 100,
      enabled: true
    },
    {
      ruleId: 'default-high-threat-block',
      name: 'Block High/Critical Threats',
      conditions: {
        minThreatLevel: 'high'
      },
      action: {
        action: 'block',
        severity: 'high',
        parameters: {
          blockType: 'user',
          duration: 1800, // 30 minutes
          reason: 'High threat level detected'
        },
        reason: 'High threat level - immediate user block'
      },
      priority: 90,
      enabled: true
    },
    {
      ruleId: 'default-rate-limit-violation',
      name: 'Rate Limit on Violations',
      conditions: {
        threatTypes: ['rate_limit'],
        rateLimitThreshold: 5
      },
      action: {
        action: 'rate_limit',
        severity: 'medium',
        parameters: {
          requestsPerMinute: 5,
          reason: 'Excessive rate limit violations'
        },
        reason: 'Rate limit violations - apply strict limits'
      },
      priority: 80,
      enabled: true
    },
    {
      ruleId: 'default-critical-alert',
      name: 'Alert on Critical Threats',
      conditions: {
        minThreatLevel: 'critical'
      },
      action: {
        action: 'alert',
        severity: 'critical',
        parameters: {
          recipients: ['security@truevow.com'],
          message: 'Critical threat detected - immediate action required'
        },
        reason: 'Critical threat - send immediate alert'
      },
      priority: 70,
      enabled: true
    }
  ]
}

// Singleton instance
let agentInstance: DeterministicThreatAgent | null = null

/**
 * Get or create deterministic agent instance
 */
export function getDeterministicAgent(): DeterministicThreatAgent {
  if (!agentInstance) {
    agentInstance = new DeterministicThreatAgent()
  }
  return agentInstance
}

