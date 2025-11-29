/**
 * Auto-Assignment Engine
 * 
 * Automatically assigns leads to sales reps based on rules
 */

import { adminSupabase } from '@/lib/supabaseClient'
import { getLeadScore } from './leadScoring'

export interface AssignmentRule {
  ruleId: string
  ruleType: 'round_robin' | 'territory' | 'expertise' | 'workload' | 'hybrid'
  config: Record<string, any>
  priority: number
  appliesTo: {
    practiceAreas?: string[]
    firmSizes?: string[]
    regions?: string[]
    scoreCategories?: string[]
  }
  assignmentPool: string[] // User IDs
}

export interface AssignmentResult {
  assignedTo: string
  assignmentMethod: string
  ruleId?: string
  workload?: number
  capacity?: number
}

/**
 * Auto-assign a lead to a sales rep
 */
export async function autoAssignLead(leadId: string): Promise<AssignmentResult> {
  try {
    // Get lead data
    const { data: lead, error: leadError } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', leadId)
      .single()

    if (leadError || !lead) {
      throw new Error(`Lead not found: ${leadId}`)
    }

    // Get lead score
    const leadScore = await getLeadScore(leadId)
    const scoreCategory = leadScore?.scoreCategory || 'F'

    // Get applicable assignment rules
    const applicableRules = await getApplicableRules(lead, scoreCategory)

    if (applicableRules.length === 0) {
      throw new Error('No applicable assignment rules found')
    }

    // Sort by priority (lower = higher priority)
    applicableRules.sort((a, b) => a.priority - b.priority)

    // Try each rule in order until one succeeds
    for (const rule of applicableRules) {
      try {
        const assignment = await assignUsingRule(leadId, lead, rule)
        if (assignment) {
          return assignment
        }
      } catch (error) {
        console.error(`[Auto-Assignment] Rule ${rule.ruleId} failed:`, error)
        continue
      }
    }

    throw new Error('All assignment rules failed')
  } catch (error: any) {
    console.error('[Auto-Assignment] Error assigning lead:', error)
    throw error
  }
}

/**
 * Get applicable assignment rules for a lead
 */
async function getApplicableRules(lead: any, scoreCategory: string): Promise<AssignmentRule[]> {
  try {
    const { data: rules, error } = await adminSupabase
      .from('sales_assignment_rules')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: true })

    if (error || !rules) {
      return []
    }

    const applicable: AssignmentRule[] = []

    for (const rule of rules) {
      // Check if rule applies to this lead
      const applies = checkRuleApplies(rule, lead, scoreCategory)
      if (applies) {
        applicable.push({
          ruleId: rule.rule_id,
          ruleType: rule.rule_type,
          config: rule.rule_config || {},
          priority: rule.priority || 100,
          appliesTo: {
            practiceAreas: rule.applies_to_practice_areas || [],
            firmSizes: rule.applies_to_firm_sizes || [],
            regions: rule.applies_to_regions || [],
            scoreCategories: rule.applies_to_score_categories || []
          },
          assignmentPool: rule.assignment_pool || []
        })
      }
    }

    return applicable
  } catch (error) {
    console.error('[Auto-Assignment] Error getting rules:', error)
    return []
  }
}

/**
 * Check if a rule applies to a lead
 */
function checkRuleApplies(rule: any, lead: any, scoreCategory: string): boolean {
  // Check practice areas
  if (rule.applies_to_practice_areas && rule.applies_to_practice_areas.length > 0) {
    const practiceArea = lead.practice_area || ''
    if (!rule.applies_to_practice_areas.some((pa: string) => practiceArea.includes(pa))) {
      return false
    }
  }

  // Check firm sizes
  if (rule.applies_to_firm_sizes && rule.applies_to_firm_sizes.length > 0) {
    const firmSize = lead.firm_size || ''
    if (!rule.applies_to_firm_sizes.some((fs: string) => firmSize.includes(fs))) {
      return false
    }
  }

  // Check regions
  if (rule.applies_to_regions && rule.applies_to_regions.length > 0) {
    const region = lead.region || lead.state || ''
    if (!rule.applies_to_regions.some((r: string) => region.includes(r))) {
      return false
    }
  }

  // Check score categories
  if (rule.applies_to_score_categories && rule.applies_to_score_categories.length > 0) {
    if (!rule.applies_to_score_categories.includes(scoreCategory)) {
      return false
    }
  }

  return true
}

/**
 * Assign lead using a specific rule
 */
async function assignUsingRule(
  leadId: string,
  lead: any,
  rule: AssignmentRule
): Promise<AssignmentResult | null> {
  switch (rule.ruleType) {
    case 'round_robin':
      return await assignRoundRobin(leadId, rule)
    case 'territory':
      return await assignByTerritory(leadId, lead, rule)
    case 'expertise':
      return await assignByExpertise(leadId, lead, rule)
    case 'workload':
      return await assignByWorkload(leadId, rule)
    case 'hybrid':
      return await assignHybrid(leadId, lead, rule)
    default:
      throw new Error(`Unknown assignment rule type: ${rule.ruleType}`)
  }
}

/**
 * Round-robin assignment
 */
async function assignRoundRobin(leadId: string, rule: AssignmentRule): Promise<AssignmentResult | null> {
  if (rule.assignmentPool.length === 0) {
    return null
  }

  // Get last assignment for this rule
  const { data: lastAssignment } = await adminSupabase
    .from('sales_lead_assignments')
    .select('assigned_to')
    .eq('assignment_method', 'round_robin')
    .order('assigned_at', { ascending: false })
    .limit(1)
    .single()

  // Find next rep in rotation
  let nextIndex = 0
  if (lastAssignment) {
    const lastIndex = rule.assignmentPool.indexOf(lastAssignment.assigned_to)
    if (lastIndex >= 0) {
      nextIndex = (lastIndex + 1) % rule.assignmentPool.length
    }
  }

  const assignedTo = rule.assignmentPool[nextIndex]

  // Get rep workload
  const workload = await getRepWorkload(assignedTo)

  // Create assignment
  await createAssignment(leadId, assignedTo, 'round_robin', rule.ruleId, workload)

  return {
    assignedTo,
    assignmentMethod: 'round_robin',
    ruleId: rule.ruleId,
    workload
  }
}

/**
 * Territory-based assignment
 */
async function assignByTerritory(leadId: string, lead: any, rule: AssignmentRule): Promise<AssignmentResult | null> {
  // Get territory mapping from rule config
  const territoryMap = rule.config.territoryMap || {}
  const region = lead.region || lead.state || ''

  // Find rep for this territory
  const territoryRep = territoryMap[region]
  if (!territoryRep || !rule.assignmentPool.includes(territoryRep)) {
    return null
  }

  const workload = await getRepWorkload(territoryRep)

  await createAssignment(leadId, territoryRep, 'territory', rule.ruleId, workload)

  return {
    assignedTo: territoryRep,
    assignmentMethod: 'territory',
    ruleId: rule.ruleId,
    workload
  }
}

/**
 * Expertise-based assignment
 */
async function assignByExpertise(leadId: string, lead: any, rule: AssignmentRule): Promise<AssignmentResult | null> {
  // Get expertise mapping from rule config
  const expertiseMap = rule.config.expertiseMap || {}
  const practiceArea = lead.practice_area || ''

  // Find rep with matching expertise
  const expertRep = expertiseMap[practiceArea]
  if (!expertRep || !rule.assignmentPool.includes(expertRep)) {
    return null
  }

  const workload = await getRepWorkload(expertRep)

  await createAssignment(leadId, expertRep, 'expertise', rule.ruleId, workload)

  return {
    assignedTo: expertRep,
    assignmentMethod: 'expertise',
    ruleId: rule.ruleId,
    workload
  }
}

/**
 * Workload-based assignment (assign to rep with least workload)
 */
async function assignByWorkload(leadId: string, rule: AssignmentRule): Promise<AssignmentResult | null> {
  if (rule.assignmentPool.length === 0) {
    return null
  }

  // Get workload for all reps in pool
  const workloads = await Promise.all(
    rule.assignmentPool.map(async (repId) => ({
      repId,
      workload: await getRepWorkload(repId)
    }))
  )

  // Sort by workload (ascending)
  workloads.sort((a, b) => a.workload - b.workload)

  // Assign to rep with least workload
  const assignedTo = workloads[0].repId
  const workload = workloads[0].workload

  await createAssignment(leadId, assignedTo, 'workload', rule.ruleId, workload)

  return {
    assignedTo,
    assignmentMethod: 'workload',
    ruleId: rule.ruleId,
    workload
  }
}

/**
 * Hybrid assignment (combines multiple methods)
 */
async function assignHybrid(leadId: string, lead: any, rule: AssignmentRule): Promise<AssignmentResult | null> {
  // Try territory first, then expertise, then workload
  const territoryResult = await assignByTerritory(leadId, lead, rule)
  if (territoryResult) return territoryResult

  const expertiseResult = await assignByExpertise(leadId, lead, rule)
  if (expertiseResult) return expertiseResult

  return await assignByWorkload(leadId, rule)
}

/**
 * Get rep's current workload (number of active leads)
 */
async function getRepWorkload(repId: string): Promise<number> {
  const { count } = await adminSupabase
    .from('sales_lead_assignments')
    .select('*', { count: 'exact', head: true })
    .eq('assigned_to', repId)
    .eq('assignment_status', 'active')

  return count || 0
}

/**
 * Create assignment record
 */
async function createAssignment(
  leadId: string,
  assignedTo: string,
  method: string,
  ruleId?: string,
  workload?: number
): Promise<void> {
  // Unassign any existing active assignment
  await adminSupabase
    .from('sales_lead_assignments')
    .update({
      assignment_status: 'reassigned',
      unassigned_at: new Date().toISOString()
    })
    .eq('lead_id', leadId)
    .eq('assignment_status', 'active')

  // Create new assignment
  const { error } = await adminSupabase
    .from('sales_lead_assignments')
    .insert({
      lead_id: leadId,
      assigned_to: assignedTo,
      assignment_method: method,
      assignment_rule_id: ruleId || null,
      assignment_status: 'active',
      rep_current_workload: workload || 0
    })

  if (error) {
    throw error
  }
}

/**
 * Reassign a lead
 */
export async function reassignLead(
  leadId: string,
  newRepId: string,
  reason: string
): Promise<void> {
  try {
    // Get current assignment
    const { data: currentAssignment } = await adminSupabase
      .from('sales_lead_assignments')
      .select('assignment_id')
      .eq('lead_id', leadId)
      .eq('assignment_status', 'active')
      .single()

    // Unassign current
    if (currentAssignment) {
      await adminSupabase
        .from('sales_lead_assignments')
        .update({
          assignment_status: 'reassigned',
          unassigned_at: new Date().toISOString(),
          reassignment_reason: reason
        })
        .eq('assignment_id', currentAssignment.assignment_id)
    }

    // Create new assignment
    const workload = await getRepWorkload(newRepId)
    await createAssignment(leadId, newRepId, 'manual', undefined, workload)
  } catch (error) {
    console.error('[Auto-Assignment] Error reassigning lead:', error)
    throw error
  }
}

