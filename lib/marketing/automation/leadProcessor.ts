/**
 * Lead Processing Orchestrator
 * 
 * Main entry point for automated lead processing
 * Coordinates: scoring, assignment, welcome sequences, duplicate detection
 */

import { calculateLeadScore } from './leadScoring'
import { autoAssignLead } from './autoAssignment'
import { triggerWelcomeSequence } from './welcomeSequences'
import { detectDuplicates } from './duplicateDetection'
import { adminSupabase } from '@/lib/supabaseClient'

export interface LeadProcessingResult {
  leadId: string
  score?: {
    totalScore: number
    category: string
  }
  assignedTo?: string
  assignmentMethod?: string
  welcomeSequenceId?: string
  duplicates?: Array<{
    leadId: string
    confidence: number
  }>
  processingStatus: 'completed' | 'failed' | 'partial'
  errors?: string[]
}

/**
 * Process a new lead (main entry point)
 */
export async function processNewLead(leadId: string): Promise<LeadProcessingResult> {
  const result: LeadProcessingResult = {
    leadId,
    processingStatus: 'completed',
    errors: []
  }

  try {
    // Step 1: Detect duplicates FIRST (before processing)
    console.log(`[Lead Processing] Step 1: Detecting duplicates for lead ${leadId}`)
    try {
      const duplicates = await detectDuplicates(leadId)
      if (duplicates.length > 0) {
        result.duplicates = duplicates.map(d => ({
          leadId: d.leadId,
          confidence: d.matchConfidence
        }))
        console.log(`[Lead Processing] Found ${duplicates.length} potential duplicates`)
      }
    } catch (error: any) {
      console.error('[Lead Processing] Duplicate detection failed:', error)
      result.errors?.push(`Duplicate detection: ${error.message}`)
      result.processingStatus = 'partial'
    }

    // Step 2: Calculate lead score
    console.log(`[Lead Processing] Step 2: Calculating score for lead ${leadId}`)
    try {
      const scoreResult = await calculateLeadScore(leadId)
      result.score = {
        totalScore: scoreResult.totalScore,
        category: scoreResult.scoreCategory
      }
      console.log(`[Lead Processing] Lead score: ${scoreResult.totalScore} (${scoreResult.scoreCategory})`)
    } catch (error: any) {
      console.error('[Lead Processing] Scoring failed:', error)
      result.errors?.push(`Scoring: ${error.message}`)
      result.processingStatus = 'partial'
    }

    // Step 3: Auto-assign to sales rep
    console.log(`[Lead Processing] Step 3: Auto-assigning lead ${leadId}`)
    try {
      const assignment = await autoAssignLead(leadId)
      result.assignedTo = assignment.assignedTo
      result.assignmentMethod = assignment.assignmentMethod
      console.log(`[Lead Processing] Assigned to: ${assignment.assignedTo} (${assignment.assignmentMethod})`)
    } catch (error: any) {
      console.error('[Lead Processing] Auto-assignment failed:', error)
      result.errors?.push(`Auto-assignment: ${error.message}`)
      result.processingStatus = 'partial'
    }

    // Step 4: Trigger welcome sequence
    console.log(`[Lead Processing] Step 4: Triggering welcome sequence for lead ${leadId}`)
    try {
      const sequenceId = await triggerWelcomeSequence(leadId, 'new_lead')
      if (sequenceId) {
        result.welcomeSequenceId = sequenceId
        console.log(`[Lead Processing] Welcome sequence started: ${sequenceId}`)
      }
    } catch (error: any) {
      console.error('[Lead Processing] Welcome sequence failed:', error)
      result.errors?.push(`Welcome sequence: ${error.message}`)
      // Don't mark as partial for welcome sequence failures
    }

    // Step 5: Update lead processing status
    await updateLeadProcessingStatus(leadId, result)

    return result
  } catch (error: any) {
    console.error('[Lead Processing] Fatal error:', error)
    result.processingStatus = 'failed'
    result.errors?.push(`Fatal error: ${error.message}`)
    await updateLeadProcessingStatus(leadId, result)
    throw error
  }
}

/**
 * Process a qualified lead (different trigger)
 */
export async function processQualifiedLead(leadId: string): Promise<LeadProcessingResult> {
  const result: LeadProcessingResult = {
    leadId,
    processingStatus: 'completed',
    errors: []
  }

  try {
    // Recalculate score
    try {
      const scoreResult = await calculateLeadScore(leadId)
      result.score = {
        totalScore: scoreResult.totalScore,
        category: scoreResult.scoreCategory
      }
    } catch (error: any) {
      result.errors?.push(`Scoring: ${error.message}`)
      result.processingStatus = 'partial'
    }

    // Trigger qualified lead welcome sequence
    try {
      const sequenceId = await triggerWelcomeSequence(leadId, 'qualified_lead')
      if (sequenceId) {
        result.welcomeSequenceId = sequenceId
      }
    } catch (error: any) {
      result.errors?.push(`Welcome sequence: ${error.message}`)
    }

    await updateLeadProcessingStatus(leadId, result)
    return result
  } catch (error: any) {
    result.processingStatus = 'failed'
    result.errors?.push(`Fatal error: ${error.message}`)
    await updateLeadProcessingStatus(leadId, result)
    throw error
  }
}

/**
 * Update lead processing status in database
 */
async function updateLeadProcessingStatus(
  leadId: string,
  result: LeadProcessingResult
): Promise<void> {
  try {
    // Check if processing record exists
    const { data: existing } = await adminSupabase
      .from('marketing_lead_processing')
      .select('processing_id')
      .eq('lead_id', leadId)
      .single()

    const processingData = {
      lead_id: leadId,
      workflow_type: 'inbound',
      processing_status: result.processingStatus === 'completed' ? 'completed' : 
                        result.processingStatus === 'failed' ? 'failed' : 'processing',
      qualification_result: result.score?.category || null,
      qualification_score: result.score?.totalScore || null,
      routing_decision: result.assignedTo || null,
      auto_actions_taken: [
        result.score ? 'scored' : null,
        result.assignedTo ? 'assigned' : null,
        result.welcomeSequenceId ? 'welcome_sequence_started' : null,
        result.duplicates && result.duplicates.length > 0 ? 'duplicates_detected' : null
      ].filter(Boolean),
      processing_log: [
        {
          step: 'duplicate_detection',
          status: result.duplicates ? 'completed' : 'skipped',
          timestamp: new Date().toISOString()
        },
        {
          step: 'scoring',
          status: result.score ? 'completed' : 'failed',
          timestamp: new Date().toISOString()
        },
        {
          step: 'auto_assignment',
          status: result.assignedTo ? 'completed' : 'failed',
          timestamp: new Date().toISOString()
        },
        {
          step: 'welcome_sequence',
          status: result.welcomeSequenceId ? 'completed' : 'skipped',
          timestamp: new Date().toISOString()
        }
      ],
      metadata: {
        errors: result.errors || [],
        assignmentMethod: result.assignmentMethod
      }
    }

    if (existing) {
      await adminSupabase
        .from('marketing_lead_processing')
        .update(processingData)
        .eq('processing_id', existing.processing_id)
    } else {
      await adminSupabase
        .from('marketing_lead_processing')
        .insert(processingData)
    }
  } catch (error) {
    console.error('[Lead Processing] Error updating status:', error)
    // Don't throw - this is just logging
  }
}

/**
 * Batch process multiple leads
 */
export async function batchProcessLeads(leadIds: string[]): Promise<LeadProcessingResult[]> {
  const results: LeadProcessingResult[] = []

  for (const leadId of leadIds) {
    try {
      const result = await processNewLead(leadId)
      results.push(result)
    } catch (error: any) {
      results.push({
        leadId,
        processingStatus: 'failed',
        errors: [error.message]
      })
    }
  }

  return results
}

