/**
 * Welcome Sequence Automation
 * 
 * Automatically triggers and executes welcome sequences for new leads
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface WelcomeSequenceStep {
  stepNumber: number
  channel: 'email' | 'sms' | 'chat' | 'phone'
  delayDays: number
  delayHours?: number
  templateId?: string
  message?: string
  subject?: string
  action?: string
  conditions?: Record<string, any>
}

export interface WelcomeSequence {
  sequenceId: string
  sequenceName: string
  sequenceType: string
  triggerEvent: string
  steps: WelcomeSequenceStep[]
  channels: string[]
}

/**
 * Trigger welcome sequence for a lead
 */
export async function triggerWelcomeSequence(
  leadId: string,
  triggerEvent: 'new_lead' | 'qualified_lead' | 'demo_request' | 'trial_start' | 'founding_member'
): Promise<string | null> {
  try {
    // Find active sequence for this trigger
    const { data: sequences, error } = await adminSupabase
      .from('marketing_welcome_sequences')
      .select('*')
      .eq('trigger_event', triggerEvent)
      .eq('is_active', true)
      .order('created_at', { ascending: true })
      .limit(1)

    if (error || !sequences || sequences.length === 0) {
      console.log(`[Welcome Sequences] No active sequence found for trigger: ${triggerEvent}`)
      return null
    }

    const sequence = sequences[0]

    // Check if sequence already running for this lead
    const { data: existingExecution } = await adminSupabase
      .from('marketing_welcome_sequence_executions')
      .select('execution_id')
      .eq('lead_id', leadId)
      .eq('sequence_id', sequence.sequence_id)
      .eq('execution_status', 'active')
      .single()

    if (existingExecution) {
      console.log(`[Welcome Sequences] Sequence already running for lead ${leadId}`)
      return existingExecution.execution_id
    }

    // Parse sequence steps
    const steps = sequence.sequence_steps as WelcomeSequenceStep[]
    const totalSteps = steps.length

    // Calculate next action time (first step)
    const firstStep = steps[0]
    const nextActionAt = calculateNextActionTime(firstStep.delayDays, firstStep.delayHours)

    // Create execution record
    const { data: execution, error: execError } = await adminSupabase
      .from('marketing_welcome_sequence_executions')
      .insert({
        sequence_id: sequence.sequence_id,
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
      await executeSequenceStep(execution.execution_id, leadId, sequence.sequence_id, firstStep, 0)
    }

    return execution.execution_id
  } catch (error: any) {
    console.error('[Welcome Sequences] Error triggering sequence:', error)
    throw error
  }
}

/**
 * Execute a sequence step
 */
async function executeSequenceStep(
  executionId: string,
  leadId: string,
  sequenceId: string,
  step: WelcomeSequenceStep,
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
      console.log(`[Welcome Sequences] Step ${stepNumber} conditions not met, skipping`)
      await skipSequenceStep(executionId, stepNumber)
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
      case 'chat':
        await executeChatStep(leadId, step)
        break
      case 'phone':
        await executePhoneStep(leadId, step)
        break
    }

    // Update execution
    await adminSupabase
      .from('marketing_welcome_sequence_executions')
      .update({
        current_step: stepNumber + 1,
        steps_completed: stepNumber + 1,
        next_action_at: getNextStepActionTime(executionId, stepNumber + 1)
      })
      .eq('execution_id', executionId)

    // Log step execution
    await logSequenceStep(executionId, stepNumber, 'completed', null)
  } catch (error: any) {
    console.error(`[Welcome Sequences] Error executing step ${stepNumber}:`, error)
    await logSequenceStep(executionId, stepNumber, 'failed', error.message)
    throw error
  }
}

/**
 * Execute email step
 */
async function executeEmailStep(leadId: string, step: WelcomeSequenceStep): Promise<void> {
  // Create email campaign record or send email
  // This would integrate with your email service
  console.log(`[Welcome Sequences] Executing email step for lead ${leadId}`)
  
  // TODO: Integrate with email service (SendGrid, Mailgun, etc.)
  // For now, just log it
}

/**
 * Execute SMS step
 */
async function executeSMSStep(leadId: string, step: WelcomeSequenceStep): Promise<void> {
  console.log(`[Welcome Sequences] Executing SMS step for lead ${leadId}`)
  // TODO: Integrate with SMS service (Twilio, etc.)
}

/**
 * Execute chat step
 */
async function executeChatStep(leadId: string, step: WelcomeSequenceStep): Promise<void> {
  console.log(`[Welcome Sequences] Executing chat step for lead ${leadId}`)
  // TODO: Integrate with chat service
}

/**
 * Execute phone step
 */
async function executePhoneStep(leadId: string, step: WelcomeSequenceStep): Promise<void> {
  console.log(`[Welcome Sequences] Executing phone step for lead ${leadId}`)
  // TODO: Integrate with phone service
}

/**
 * Check if step conditions are met
 */
function checkStepConditions(lead: any, conditions: Record<string, any>): boolean {
  // Check score category
  if (conditions.scoreCategory) {
    // Would need to get lead score
    // For now, return true
  }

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

  return true
}

/**
 * Skip a sequence step
 */
async function skipSequenceStep(executionId: string, stepNumber: number): Promise<void> {
  await adminSupabase
    .from('marketing_welcome_sequence_executions')
    .update({
      steps_skipped: adminSupabase.raw('steps_skipped + 1')
    })
    .eq('execution_id', executionId)

  await logSequenceStep(executionId, stepNumber, 'skipped', 'Conditions not met')
}

/**
 * Get next step action time
 */
function getNextStepActionTime(executionId: string, nextStepNumber: number): string | null {
  // Get sequence and calculate next step time
  // For now, return null (would need to fetch sequence steps)
  return null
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
 * Log sequence step execution
 */
async function logSequenceStep(
  executionId: string,
  stepNumber: number,
  status: 'completed' | 'failed' | 'skipped',
  error?: string | null
): Promise<void> {
  // Get current execution log
  const { data: execution } = await adminSupabase
    .from('marketing_welcome_sequence_executions')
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
    .from('marketing_welcome_sequence_executions')
    .update({ execution_log: log })
    .eq('execution_id', executionId)
}

/**
 * Process pending sequence steps (cron job)
 */
export async function processPendingSequenceSteps(): Promise<number> {
  try {
    const now = new Date()

    // Get executions with pending next actions
    const { data: executions, error } = await adminSupabase
      .from('marketing_welcome_sequence_executions')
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
        // Get sequence
        const { data: sequence } = await adminSupabase
          .from('marketing_welcome_sequences')
          .select('*')
          .eq('sequence_id', execution.sequence_id)
          .single()

        if (!sequence) continue

        const steps = sequence.sequence_steps as WelcomeSequenceStep[]
        const currentStep = steps[execution.current_step]

        if (currentStep) {
          await executeSequenceStep(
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
            .from('marketing_welcome_sequence_executions')
            .update({
              execution_status: 'completed',
              completed_at: new Date().toISOString(),
              next_action_at: null
            })
            .eq('execution_id', execution.execution_id)
        }
      } catch (error) {
        console.error(`[Welcome Sequences] Error processing execution ${execution.execution_id}:`, error)
      }
    }

    return processed
  } catch (error) {
    console.error('[Welcome Sequences] Error processing pending steps:', error)
    throw error
  }
}

