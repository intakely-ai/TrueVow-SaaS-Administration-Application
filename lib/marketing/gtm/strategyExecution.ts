/**
 * GTM Strategy Execution Engine
 * 
 * Deterministic execution of Go-to-Market strategies
 * NO LLM - Pure rule-based automation
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface GTMStrategy {
  strategyId: string
  strategyName: string
  strategyType: 'launch' | 'expansion' | 'retention' | 'referral' | 'partnership'
  executionPlan: {
    phases: Array<{
      phaseName: string
      steps: Array<{
        stepName: string
        action: string
        config: Record<string, any>
        dependencies?: string[]
      }>
      milestones: Array<{
        milestoneName: string
        targetDate?: string
        successCriteria: Record<string, any>
      }>
    }>
  }
  targetMetrics: {
    targetLeads?: number
    targetConversions?: number
    targetRevenue?: number
    targetEngagement?: number
  }
}

export interface StrategyExecutionResult {
  strategyId: string
  currentPhase: string
  completionPercentage: number
  milestonesCompleted: number
  totalMilestones: number
  results: {
    leadsGenerated: number
    conversions: number
    revenue: number
    engagement: number
  }
  status: 'active' | 'completed' | 'paused' | 'failed'
}

/**
 * Execute GTM strategy
 */
export async function executeGTMStrategy(strategyId: string): Promise<StrategyExecutionResult> {
  try {
    // Get strategy
    const { data: strategy, error: strategyError } = await adminSupabase
      .from('marketing_gtm_strategies')
      .select('*')
      .eq('strategy_id', strategyId)
      .single()

    if (strategyError || !strategy) {
      throw new Error(`Strategy not found: ${strategyId}`)
    }

    // Update strategy status
    await adminSupabase
      .from('marketing_gtm_strategies')
      .update({
        strategy_status: 'active',
        current_phase: strategy.execution_plan?.phases?.[0]?.phaseName || 'Phase 1'
      })
      .eq('strategy_id', strategyId)

    // Execute current phase
    const executionPlan = strategy.execution_plan as any
    const currentPhase = executionPlan?.phases?.[0]

    if (!currentPhase) {
      throw new Error('No phases defined in execution plan')
    }

    // Execute phase steps
    await executePhaseSteps(strategyId, currentPhase)

    // Calculate progress
    const progress = await calculateStrategyProgress(strategyId, strategy)

    // Get results
    const results = await getStrategyResults(strategyId, strategy)

    return {
      strategyId,
      currentPhase: progress.currentPhase,
      completionPercentage: progress.completionPercentage,
      milestonesCompleted: progress.milestonesCompleted,
      totalMilestones: progress.totalMilestones,
      results,
      status: 'active'
    }
  } catch (error: any) {
    console.error('[GTM Execution] Error executing strategy:', error)
    throw error
  }
}

/**
 * Execute phase steps
 */
async function executePhaseSteps(strategyId: string, phase: any): Promise<void> {
  const steps = phase.steps || []

  for (const step of steps) {
    try {
      // Check dependencies
      if (step.dependencies && step.dependencies.length > 0) {
        const depsMet = await checkDependencies(step.dependencies)
        if (!depsMet) {
          console.log(`[GTM Execution] Step ${step.stepName} dependencies not met, skipping`)
          continue
        }
      }

      // Execute step based on action type
      await executeStepAction(strategyId, step)
    } catch (error: any) {
      console.error(`[GTM Execution] Error executing step ${step.stepName}:`, error)
      // Continue with next step
    }
  }
}

/**
 * Execute step action
 */
async function executeStepAction(strategyId: string, step: any): Promise<void> {
  const action = step.action
  const config = step.config || {}

  switch (action) {
    case 'create_campaign':
      await createCampaignFromStep(strategyId, config)
      break

    case 'target_audience':
      await targetAudienceFromStep(strategyId, config)
      break

    case 'launch_channel':
      await launchChannelFromStep(strategyId, config)
      break

    case 'track_metrics':
      await trackMetricsFromStep(strategyId, config)
      break

    case 'send_notification':
      await sendNotificationFromStep(strategyId, config)
      break

    default:
      console.log(`[GTM Execution] Unknown action: ${action}`)
  }
}

/**
 * Create campaign from step
 */
async function createCampaignFromStep(strategyId: string, config: any): Promise<void> {
  const { campaignName, channel, template } = config

  // Create campaign based on channel
  switch (channel) {
    case 'email':
      await adminSupabase
        .from('marketing_email_campaigns')
        .insert({
          campaign_name: campaignName || `GTM Campaign - ${strategyId}`,
          campaign_type: 'promotional',
          subject_line: template?.subject || 'New Campaign',
          from_email: template?.fromEmail || 'noreply@truevow.com',
          from_name: template?.fromName || 'TrueVow',
          status: 'draft'
        })
      break

    case 'sms':
      await adminSupabase
        .from('marketing_sms_campaigns')
        .insert({
          campaign_name: campaignName || `GTM SMS Campaign - ${strategyId}`,
          message_text: template?.message || 'New SMS campaign',
          status: 'draft'
        })
      break

    case 'whatsapp':
      await adminSupabase
        .from('marketing_whatsapp_campaigns')
        .insert({
          campaign_name: campaignName || `GTM WhatsApp Campaign - ${strategyId}`,
          message_text: template?.message || 'New WhatsApp campaign',
          status: 'draft'
        })
      break
  }
}

/**
 * Target audience from step
 */
async function targetAudienceFromStep(strategyId: string, config: any): Promise<void> {
  const { practiceAreas, firmSizes, regions } = config

  // Update strategy with target audience
  await adminSupabase
    .from('marketing_gtm_strategies')
    .update({
      metadata: adminSupabase.raw(`COALESCE(metadata, '{}'::jsonb) || '{"targetAudience": {"practiceAreas": ${JSON.stringify(practiceAreas)}, "firmSizes": ${JSON.stringify(firmSizes)}, "regions": ${JSON.stringify(regions)}}}'::jsonb`)
    })
    .eq('strategy_id', strategyId)
}

/**
 * Launch channel from step
 */
async function launchChannelFromStep(strategyId: string, config: any): Promise<void> {
  const { channel, campaignId } = config

  // Update campaign status to active
  switch (channel) {
    case 'email':
      await adminSupabase
        .from('marketing_email_campaigns')
        .update({ status: 'active' })
        .eq('campaign_id', campaignId)
      break

    case 'sms':
      await adminSupabase
        .from('marketing_sms_campaigns')
        .update({ status: 'active' })
        .eq('campaign_id', campaignId)
      break

    case 'whatsapp':
      await adminSupabase
        .from('marketing_whatsapp_campaigns')
        .update({ status: 'active' })
        .eq('campaign_id', campaignId)
      break
  }
}

/**
 * Track metrics from step
 */
async function trackMetricsFromStep(strategyId: string, config: any): Promise<void> {
  const { metrics } = config

  // Update strategy results
  await adminSupabase
    .from('marketing_gtm_strategies')
    .update({
      results: adminSupabase.raw(`COALESCE(results, '{}'::jsonb) || '${JSON.stringify(metrics)}'::jsonb`)
    })
    .eq('strategy_id', strategyId)
}

/**
 * Send notification from step
 */
async function sendNotificationFromStep(strategyId: string, config: any): Promise<void> {
  const { message, recipients } = config

  // Create system notification
  for (const recipientId of recipients || []) {
    await adminSupabase
      .from('system_notifications')
      .insert({
        user_id: recipientId,
        notification_type: 'gtm_strategy',
        title: 'GTM Strategy Update',
        message: message || 'Strategy execution update',
        related_module: 'marketing',
        related_record_id: strategyId
      })
  }
}

/**
 * Check dependencies
 */
async function checkDependencies(dependencies: string[]): Promise<boolean> {
  // Check if all dependencies are met
  // For now, return true (would need to implement dependency checking logic)
  return true
}

/**
 * Calculate strategy progress
 */
async function calculateStrategyProgress(strategyId: string, strategy: any): Promise<{
  currentPhase: string
  completionPercentage: number
  milestonesCompleted: number
  totalMilestones: number
}> {
  const executionPlan = strategy.execution_plan as any
  const phases = executionPlan?.phases || []

  let totalMilestones = 0
  let completedMilestones = 0

  for (const phase of phases) {
    const milestones = phase.milestones || []
    totalMilestones += milestones.length

    // Check completed milestones (would need to check actual completion)
    // For now, use strategy's milestones_completed
    completedMilestones = strategy.milestones_completed || 0
  }

  const completionPercentage = totalMilestones > 0
    ? (completedMilestones / totalMilestones) * 100
    : 0

  return {
    currentPhase: strategy.current_phase || 'Phase 1',
    completionPercentage: Math.round(completionPercentage),
    milestonesCompleted: completedMilestones,
    totalMilestones
  }
}

/**
 * Get strategy results
 */
async function getStrategyResults(strategyId: string, strategy: any): Promise<{
  leadsGenerated: number
  conversions: number
  revenue: number
  engagement: number
}> {
  const results = strategy.results || {}

  return {
    leadsGenerated: results.leadsGenerated || 0,
    conversions: results.conversions || 0,
    revenue: results.revenue || 0,
    engagement: results.engagement || 0
  }
}

/**
 * Process active GTM strategies (cron job)
 */
export async function processActiveGTMStrategies(): Promise<number> {
  try {
    const { data: strategies, error } = await adminSupabase
      .from('marketing_gtm_strategies')
      .select('*')
      .eq('strategy_status', 'active')

    if (error || !strategies || strategies.length === 0) {
      return 0
    }

    let processed = 0

    for (const strategy of strategies) {
      try {
        // Check if strategy needs execution
        const executionPlan = strategy.execution_plan as any
        const currentPhase = executionPlan?.phases?.find((p: any) => p.phaseName === strategy.current_phase)

        if (currentPhase) {
          // Execute current phase steps
          await executePhaseSteps(strategy.strategy_id, currentPhase)

          // Check milestones
          await checkMilestones(strategy.strategy_id, currentPhase)

          processed++
        }
      } catch (error) {
        console.error(`[GTM Execution] Error processing strategy ${strategy.strategy_id}:`, error)
      }
    }

    return processed
  } catch (error) {
    console.error('[GTM Execution] Error processing strategies:', error)
    throw error
  }
}

/**
 * Check milestones
 */
async function checkMilestones(strategyId: string, phase: any): Promise<void> {
  const milestones = phase.milestones || []

  for (const milestone of milestones) {
    const successCriteria = milestone.success_criteria || {}
    const criteriaMet = await checkSuccessCriteria(strategyId, successCriteria)

    if (criteriaMet) {
      // Mark milestone as completed
      await adminSupabase
        .from('marketing_gtm_strategies')
        .update({
          milestones_completed: adminSupabase.raw('milestones_completed + 1')
        })
        .eq('strategy_id', strategyId)
    }
  }
}

/**
 * Check success criteria
 */
async function checkSuccessCriteria(strategyId: string, criteria: Record<string, any>): Promise<boolean> {
  // Check each criterion
  for (const [key, value] of Object.entries(criteria)) {
    const actualValue = await getMetricValue(strategyId, key)
    
    if (typeof value === 'object' && value.operator) {
      // Compare with operator
      switch (value.operator) {
        case 'greater_than':
          if (actualValue <= value.target) return false
          break
        case 'less_than':
          if (actualValue >= value.target) return false
          break
        case 'equals':
          if (actualValue !== value.target) return false
          break
      }
    } else {
      // Simple comparison
      if (actualValue < value) return false
    }
  }

  return true
}

/**
 * Get metric value
 */
async function getMetricValue(strategyId: string, metric: string): Promise<number> {
  // Get strategy results
  const { data: strategy } = await adminSupabase
    .from('marketing_gtm_strategies')
    .select('results')
    .eq('strategy_id', strategyId)
    .single()

  const results = strategy?.results || {}
  return results[metric] || 0
}

