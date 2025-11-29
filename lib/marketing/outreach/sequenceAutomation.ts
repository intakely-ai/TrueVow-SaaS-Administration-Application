/**
 * Outreach Sequence Automation
 * 
 * Deterministic execution of outreach sequences
 * NO LLM - Pure rule-based automation
 */

import { adminSupabase } from '@/lib/supabaseClient'
import { executeEmailCampaign } from '../channels/emailAutomation'
import { executeSMSCampaign } from '../channels/smsAutomation'
import { executeWhatsAppCampaign } from '../channels/whatsappAutomation'

export interface OutreachStep {
  stepNumber: number
  channel: 'email' | 'sms' | 'whatsapp' | 'linkedin' | 'phone'
  delayDays: number
  delayHours?: number
  templateId?: string
  message?: string
  subject?: string
  action?: string
  conditions?: Record<string, any>
  branches?: Array<{
    condition: string
    action: 'continue' | 'skip' | 'pause' | 'end'
    nextStep?: number
  }>
}

/**
 * Start outreach sequence for a lead
 */
export async function startOutreachSequence(
  leadId: string,
  sequenceId: string
): Promise<string> {
  try {
    // Get sequence
    const { data: sequence, error: seqError } = await adminSupabase
      .from('sales_outreach_sequences')
      .select('*')
      .eq('sequence_id', sequenceId)
      .eq('is_active', true)
      .single()

    if (seqError || !sequence) {
      throw new Error(`Sequence not found: ${sequenceId}`)
    }

    // Check if sequence already running
    const { data: existingExecution } = await adminSupabase
      .from('sales_outreach_executions')
      .select('execution_id')
      .eq('lead_id', leadId)
      .eq('sequence_id', sequenceId)
      .eq('execution_status', 'active')
      .single()

    if (existingExecution) {
      return existingExecution.execution_id
    }

    // Parse sequence steps
    const steps = sequence.sequence_steps as OutreachStep[]
    const totalSteps = steps.length

    // Calculate next action time (first step)
    const firstStep = steps[0]
    const nextActionAt = calculateNextActionTime(firstStep.delayDays, firstStep.delayHours)

    // Create execution record
    const { data: execution, error: execError } = await adminSupabase
      .from('sales_outreach_executions')
      .insert({
        sequence_id: sequenceId,
        lead_id: leadId,
        execution_status: 'active',
        current_step: 0,
        total_steps: totalSteps,
        next_action_at: nextActionAt.toISOString()
      })
      .select('execution_id')
      .single()

    if (execError || !execution) {
      throw execError || new Error('Failed to create execution')
    }

    // Execute first step immediately if no delay
    if (firstStep.delayDays === 0 && (!firstStep.delayHours || firstStep.delayHours === 0)) {
      await executeOutreachStep(execution.execution_id, leadId, sequenceId, firstStep, 0)
    }

    return execution.execution_id
  } catch (error: any) {
    console.error('[Outreach Automation] Error starting sequence:', error)
    throw error
  }
}

/**
 * Execute outreach step
 */
async function executeOutreachStep(
  executionId: string,
  leadId: string,
  sequenceId: string,
  step: OutreachStep,
  stepNumber: number
): Promise<void> {
  try {
    // Get lead data
    const { data: lead } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', leadId)
      .single()

    if (!lead) {
      throw new Error(`Lead not found: ${leadId}`)
    }

    // Check conditions
    if (step.conditions && !checkStepConditions(lead, step.conditions)) {
      console.log(`[Outreach Automation] Step ${stepNumber} conditions not met, skipping`)
      await skipOutreachStep(executionId, stepNumber)
      return
    }

    // Execute step based on channel
    switch (step.channel) {
      case 'email':
        await executeEmailStep(leadId, step)
        break
      case 'sms':
        await executeSMSStep(leadId, step)
        break
      case 'whatsapp':
        await executeWhatsAppStep(leadId, step)
        break
      case 'linkedin':
        await executeLinkedInStep(leadId, step)
        break
      case 'phone':
        await executePhoneStep(leadId, step)
        break
    }

    // Update execution
    const nextStep = stepNumber + 1
    const steps = await getSequenceSteps(sequenceId)
    const nextStepConfig = steps[nextStep]

    let nextActionAt: string | null = null
    if (nextStepConfig) {
      nextActionAt = calculateNextActionTime(nextStepConfig.delayDays, nextStepConfig.delayHours).toISOString()
    }

    await adminSupabase
      .from('sales_outreach_executions')
      .update({
        current_step: nextStep,
        steps_completed: adminSupabase.raw('steps_completed + 1'),
        next_action_at: nextActionAt
      })
      .eq('execution_id', executionId)

    // Log step execution
    await logOutreachStep(executionId, stepNumber, 'completed', null)
  } catch (error: any) {
    console.error(`[Outreach Automation] Error executing step ${stepNumber}:`, error)
    await logOutreachStep(executionId, stepNumber, 'failed', error.message)
    throw error
  }
}

/**
 * Execute email step
 */
async function executeEmailStep(leadId: string, step: OutreachStep): Promise<void> {
  // Create email campaign and send
  // This would integrate with email automation
  console.log(`[Outreach Automation] Executing email step for lead ${leadId}`)
  
  // TODO: Create email campaign record and send
}

/**
 * Execute SMS step
 */
async function executeSMSStep(leadId: string, step: OutreachStep): Promise<void> {
  console.log(`[Outreach Automation] Executing SMS step for lead ${leadId}`)
  // TODO: Create SMS campaign and send
}

/**
 * Execute WhatsApp step
 */
async function executeWhatsAppStep(leadId: string, step: OutreachStep): Promise<void> {
  console.log(`[Outreach Automation] Executing WhatsApp step for lead ${leadId}`)
  // TODO: Create WhatsApp campaign and send
}

/**
 * Execute LinkedIn step
 */
async function executeLinkedInStep(leadId: string, step: OutreachStep): Promise<void> {
  console.log(`[Outreach Automation] Executing LinkedIn step for lead ${leadId}`)
  // TODO: Integrate with LinkedIn API
}

/**
 * Execute phone step
 */
async function executePhoneStep(leadId: string, step: OutreachStep): Promise<void> {
  console.log(`[Outreach Automation] Executing phone step for lead ${leadId}`)
  // TODO: Integrate with phone system
}

/**
 * Check step conditions
 */
function checkStepConditions(lead: any, conditions: Record<string, any>): boolean {
  // Check practice area
  if (conditions.practiceArea) {
    const practiceArea = lead.practice_area || ''
    if (!practiceArea.includes(conditions.practiceArea)) {
      return false
    }
  }

  // Check firm size
  if (conditions.firmSize) {
    const firmSize = lead.firm_size || ''
    if (!firmSize.includes(conditions.firmSize)) {
      return false
    }
  }

  // Check score category
  if (conditions.scoreCategory) {
    // Would need to get lead score
    // For now, return true
  }

  return true
}

/**
 * Skip outreach step
 */
async function skipOutreachStep(executionId: string, stepNumber: number): Promise<void> {
  await adminSupabase
    .from('sales_outreach_executions')
    .update({
      steps_skipped: adminSupabase.raw('steps_skipped + 1')
    })
    .eq('execution_id', executionId)

  await logOutreachStep(executionId, stepNumber, 'skipped', 'Conditions not met')
}

/**
 * Get sequence steps
 */
async function getSequenceSteps(sequenceId: string): Promise<OutreachStep[]> {
  const { data: sequence } = await adminSupabase
    .from('sales_outreach_sequences')
    .select('sequence_steps')
    .eq('sequence_id', sequenceId)
    .single()

  return (sequence?.sequence_steps as OutreachStep[]) || []
}

/**
 * Calculate next action time
 */
function calculateNextActionTime(delayDays: number, delayHours?: number): Date {
  const now = new Date()
  const delayMs = (delayDays * 24 * 60 * 60 * 1000) + ((delayHours || 0) * 60 * 60 * 1000)
  return new Date(now.getTime() + delayMs)
}

/**
 * Log outreach step
 */
async function logOutreachStep(
  executionId: string,
  stepNumber: number,
  status: 'completed' | 'failed' | 'skipped',
  error?: string | null
): Promise<void> {
  const { data: execution } = await adminSupabase
    .from('sales_outreach_executions')
    .select('execution_log')
    .eq('execution_id', executionId)
    .single()

  const log = execution?.execution_log || []
  log.push({
    stepNumber,
    status,
    timestamp: new Date().toISOString(),
    error: error || null
  })

  await adminSupabase
    .from('sales_outreach_executions')
    .update({ execution_log: log })
    .eq('execution_id', executionId)
}

/**
 * Process pending outreach steps (cron job)
 */
export async function processPendingOutreachSteps(): Promise<number> {
  try {
    const now = new Date()

    const { data: executions, error } = await adminSupabase
      .from('sales_outreach_executions')
      .select('*')
      .eq('execution_status', 'active')
      .lte('next_action_at', now.toISOString())
      .not('next_action_at', 'is', null)

    if (error || !executions || executions.length === 0) {
      return 0
    }

    let processed = 0

    for (const execution of executions) {
      try {
        const steps = await getSequenceSteps(execution.sequence_id)
        const currentStep = steps[execution.current_step]

        if (currentStep) {
          await executeOutreachStep(
            execution.execution_id,
            execution.lead_id,
            execution.sequence_id,
            currentStep,
            execution.current_step
          )
          processed++
        } else {
          // Sequence completed
          await adminSupabase
            .from('sales_outreach_executions')
            .update({
              execution_status: 'completed',
              completed_at: new Date().toISOString(),
              next_action_at: null
            })
            .eq('execution_id', execution.execution_id)
        }
      } catch (error) {
        console.error(`[Outreach Automation] Error processing execution ${execution.execution_id}:`, error)
      }
    }

    return processed
  } catch (error) {
    console.error('[Outreach Automation] Error processing pending steps:', error)
    throw error
  }
}

/**
 * Track outreach response
 */
export async function trackOutreachResponse(
  executionId: string,
  responseType: 'email_replied' | 'sms_replied' | 'whatsapp_replied' | 'phone_answered' | 'link_clicked'
): Promise<void> {
  try {
    await adminSupabase
      .from('sales_outreach_executions')
      .update({
        responses_received: adminSupabase.raw('responses_received + 1'),
        last_response_at: new Date().toISOString(),
        last_response_type: responseType
      })
      .eq('execution_id', executionId)

    // Recalculate reply rate
    await recalculateOutreachMetrics(executionId)
  } catch (error) {
    console.error('[Outreach Automation] Error tracking response:', error)
    throw error
  }
}

/**
 * Recalculate outreach metrics
 */
async function recalculateOutreachMetrics(executionId: string): Promise<void> {
  try {
    const { data: execution } = await adminSupabase
      .from('sales_outreach_executions')
      .select('steps_completed, responses_received')
      .eq('execution_id', executionId)
      .single()

    if (!execution) return

    const replyRate = execution.steps_completed > 0
      ? (execution.responses_received / execution.steps_completed) * 100
      : 0

    await adminSupabase
      .from('sales_outreach_executions')
      .update({ reply_rate: replyRate })
      .eq('execution_id', executionId)
  } catch (error) {
    console.error('[Outreach Automation] Error recalculating metrics:', error)
  }
}

