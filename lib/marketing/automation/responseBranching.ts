/**
 * Response-Based Sequence Branching
 * 
 * Handles conditional branching in sequences based on recipient responses
 */

import { adminSupabase } from '@/lib/supabaseClient'
import { triggerWelcomeSequence } from './welcomeSequences'

export interface BranchCondition {
  type: 'email_opened' | 'email_clicked' | 'sms_replied' | 'whatsapp_replied' | 'form_submitted' | 'link_clicked' | 'no_response'
  value?: any
  operator?: 'equals' | 'contains' | 'greater_than' | 'less_than'
  timeoutHours?: number
}

export interface SequenceBranch {
  branchId: string
  condition: BranchCondition
  nextStep?: number
  nextSequenceId?: string
  action?: 'continue' | 'skip' | 'pause' | 'end'
}

/**
 * Process response and branch sequence
 */
export async function processResponseAndBranch(
  executionId: string,
  responseType: 'email_opened' | 'email_clicked' | 'sms_replied' | 'whatsapp_replied' | 'form_submitted' | 'link_clicked',
  responseData?: Record<string, any>
): Promise<boolean> {
  try {
    // Get execution
    const { data: execution, error: execError } = await adminSupabase
      .from('marketing_welcome_sequence_executions')
      .select('*')
      .eq('execution_id', executionId)
      .single()

    if (execError || !execution) {
      throw new Error(`Execution not found: ${executionId}`)
    }

    // Get sequence
    const { data: sequence, error: seqError } = await adminSupabase
      .from('marketing_welcome_sequences')
      .select('*')
      .eq('sequence_id', execution.sequence_id)
      .single()

    if (seqError || !sequence) {
      throw new Error(`Sequence not found: ${execution.sequence_id}`)
    }

    // Get current step
    const steps = sequence.sequence_steps as any[]
    const currentStep = steps[execution.current_step]

    if (!currentStep) {
      return false
    }

    // Check for branch conditions
    const branches = currentStep.branches as SequenceBranch[] || []

    for (const branch of branches) {
      if (checkBranchCondition(branch.condition, responseType, responseData)) {
        // Execute branch action
        await executeBranchAction(execution, branch, sequence.sequence_id)
        return true
      }
    }

    // No branch matched, continue normally
    return false
  } catch (error: any) {
    console.error('[Response Branching] Error processing response:', error)
    throw error
  }
}

/**
 * Check if branch condition is met
 */
function checkBranchCondition(
  condition: BranchCondition,
  responseType: string,
  responseData?: Record<string, any>
): boolean {
  // Check response type match
  if (condition.type !== responseType && condition.type !== 'no_response') {
    return false
  }

  // Check specific conditions
  switch (condition.type) {
    case 'email_opened':
      return responseType === 'email_opened'
    
    case 'email_clicked':
      return responseType === 'email_clicked'
    
    case 'sms_replied':
      return responseType === 'sms_replied'
    
    case 'whatsapp_replied':
      return responseType === 'whatsapp_replied'
    
    case 'form_submitted':
      return responseType === 'form_submitted'
    
    case 'link_clicked':
      if (responseType === 'link_clicked' && condition.value) {
        const clickedUrl = responseData?.url || ''
        return clickedUrl.includes(condition.value)
      }
      return false
    
    case 'no_response':
      // This would be checked by timeout, not immediate response
      return false
    
    default:
      return false
  }
}

/**
 * Execute branch action
 */
async function executeBranchAction(
  execution: any,
  branch: SequenceBranch,
  sequenceId: string
): Promise<void> {
  switch (branch.action) {
    case 'continue':
      // Continue to next step (or specified step)
      if (branch.nextStep !== undefined) {
        await adminSupabase
          .from('marketing_welcome_sequence_executions')
          .update({
            current_step: branch.nextStep
          })
          .eq('execution_id', execution.execution_id)
      }
      break

    case 'skip':
      // Skip to next step
      await adminSupabase
        .from('marketing_welcome_sequence_executions')
        .update({
          current_step: execution.current_step + 1,
          steps_skipped: adminSupabase.raw('steps_skipped + 1')
        })
        .eq('execution_id', execution.execution_id)
      break

    case 'pause':
      // Pause sequence
      await adminSupabase
        .from('marketing_welcome_sequence_executions')
        .update({
          execution_status: 'paused'
        })
        .eq('execution_id', execution.execution_id)
      break

    case 'end':
      // End sequence
      await adminSupabase
        .from('marketing_welcome_sequence_executions')
        .update({
          execution_status: 'completed',
          completed_at: new Date().toISOString()
        })
        .eq('execution_id', execution.execution_id)
      break
  }

  // If branch points to different sequence, trigger it
  if (branch.nextSequenceId) {
    await triggerWelcomeSequence(execution.lead_id, 'new_lead') // Would need to determine trigger type
  }
}

/**
 * Check for no-response timeout and branch
 */
export async function checkNoResponseTimeouts(): Promise<number> {
  try {
    const now = new Date()

    // Get active executions
    const { data: executions, error } = await adminSupabase
      .from('marketing_welcome_sequence_executions')
      .select('*')
      .eq('execution_status', 'active')
      .not('next_action_at', 'is', null)
      .lte('next_action_at', now.toISOString())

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

        const steps = sequence.sequence_steps as any[]
        const currentStep = steps[execution.current_step]

        if (!currentStep) continue

        // Check for no-response branch
        const branches = currentStep.branches as SequenceBranch[] || []
        const noResponseBranch = branches.find(b => b.condition.type === 'no_response')

        if (noResponseBranch && noResponseBranch.condition.timeoutHours) {
          const timeoutMs = noResponseBranch.condition.timeoutHours * 60 * 60 * 1000
          const stepTime = new Date(execution.next_action_at)
          const timeSinceStep = now.getTime() - stepTime.getTime()

          if (timeSinceStep >= timeoutMs) {
            // No response timeout reached, execute branch
            await executeBranchAction(execution, noResponseBranch, execution.sequence_id)
            processed++
          }
        }
      } catch (error) {
        console.error(`[Response Branching] Error processing execution ${execution.execution_id}:`, error)
      }
    }

    return processed
  } catch (error) {
    console.error('[Response Branching] Error checking timeouts:', error)
    throw error
  }
}

/**
 * Track response for branching
 */
export async function trackResponse(
  executionId: string,
  responseType: 'email_opened' | 'email_clicked' | 'sms_replied' | 'whatsapp_replied' | 'form_submitted' | 'link_clicked',
  responseData?: Record<string, any>
): Promise<void> {
  try {
    // Update execution with response
    await adminSupabase
      .from('marketing_welcome_sequence_executions')
      .update({
        responses_received: adminSupabase.raw('responses_received + 1'),
        last_response_at: new Date().toISOString()
      })
      .eq('execution_id', executionId)

    // Process branching
    await processResponseAndBranch(executionId, responseType, responseData)
  } catch (error) {
    console.error('[Response Branching] Error tracking response:', error)
    throw error
  }
}

