/**
 * Lead Scoring Engine
 * 
 * Multi-factor lead scoring system
 * Calculates lead scores based on multiple factors
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface LeadScoreFactors {
  firmSize?: number
  practiceArea?: number
  engagement?: number
  budget?: number
  urgency?: number
  referral?: number
  custom?: Record<string, number>
}

export interface LeadScoreResult {
  totalScore: number
  scoreCategory: 'A' | 'B' | 'C' | 'F'
  breakdown: LeadScoreFactors
  factors: {
    firmSizeScore: number
    practiceAreaScore: number
    engagementScore: number
    budgetScore: number
    urgencyScore: number
    referralScore: number
  }
}

/**
 * Calculate lead score based on multiple factors
 */
export async function calculateLeadScore(leadId: string): Promise<LeadScoreResult> {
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

    // Calculate individual factor scores
    const firmSizeScore = calculateFirmSizeScore(lead)
    const practiceAreaScore = calculatePracticeAreaScore(lead)
    const engagementScore = await calculateEngagementScore(leadId)
    const budgetScore = calculateBudgetScore(lead)
    const urgencyScore = calculateUrgencyScore(lead)
    const referralScore = calculateReferralScore(lead)

    // Calculate total score (weighted)
    const totalScore = Math.min(100, Math.round(
      (firmSizeScore * 0.20) +
      (practiceAreaScore * 0.20) +
      (engagementScore * 0.25) +
      (budgetScore * 0.15) +
      (urgencyScore * 0.10) +
      (referralScore * 0.10)
    ))

    // Determine category
    let scoreCategory: 'A' | 'B' | 'C' | 'F'
    if (totalScore >= 80) {
      scoreCategory = 'A'
    } else if (totalScore >= 60) {
      scoreCategory = 'B'
    } else if (totalScore >= 40) {
      scoreCategory = 'C'
    } else {
      scoreCategory = 'F'
    }

    const breakdown: LeadScoreFactors = {
      firmSize: firmSizeScore,
      practiceArea: practiceAreaScore,
      engagement: engagementScore,
      budget: budgetScore,
      urgency: urgencyScore,
      referral: referralScore
    }

    // Save score to database
    await saveLeadScore(leadId, {
      totalScore,
      scoreCategory,
      breakdown,
      factors: {
        firmSizeScore,
        practiceAreaScore,
        engagementScore,
        budgetScore,
        urgencyScore,
        referralScore
      }
    })

    return {
      totalScore,
      scoreCategory,
      breakdown,
      factors: {
        firmSizeScore,
        practiceAreaScore,
        engagementScore,
        budgetScore,
        urgencyScore,
        referralScore
      }
    }
  } catch (error: any) {
    console.error('[Lead Scoring] Error calculating score:', error)
    throw error
  }
}

/**
 * Calculate firm size score (0-20 points)
 */
function calculateFirmSizeScore(lead: any): number {
  const firmSize = lead.firm_size || ''
  
  if (firmSize.includes('50+') || firmSize.includes('100+')) {
    return 20
  } else if (firmSize.includes('20-50') || firmSize.includes('20-49')) {
    return 15
  } else if (firmSize.includes('10-20') || firmSize.includes('10-19')) {
    return 12
  } else if (firmSize.includes('5-10') || firmSize.includes('5-9')) {
    return 8
  } else if (firmSize.includes('1-5') || firmSize.includes('Solo')) {
    return 5
  }
  
  return 0
}

/**
 * Calculate practice area score (0-20 points)
 */
function calculatePracticeAreaScore(lead: any): number {
  // High-value practice areas get higher scores
  const highValueAreas = ['personal_injury', 'mass_tort', 'class_action', 'employment']
  const mediumValueAreas = ['family', 'criminal', 'business', 'real_estate']
  
  const practiceArea = lead.practice_area || ''
  
  if (highValueAreas.some(area => practiceArea.toLowerCase().includes(area))) {
    return 20
  } else if (mediumValueAreas.some(area => practiceArea.toLowerCase().includes(area))) {
    return 15
  } else if (practiceArea) {
    return 10
  }
  
  return 0
}

/**
 * Calculate engagement score (0-25 points)
 */
async function calculateEngagementScore(leadId: string): Promise<number> {
  try {
    // Check for interactions (emails opened, links clicked, demos scheduled, etc.)
    const { count: emailInteractions } = await adminSupabase
      .from('marketing_email_campaigns')
      .select('*', { count: 'exact', head: true })
      .eq('lead_id', leadId)
      .not('opened_at', 'is', null)

    const { count: demoRequests } = await adminSupabase
      .from('sales_leads')
      .select('*', { count: 'exact', head: true })
      .eq('lead_id', leadId)
      .not('demo_requested_at', 'is', null)

    const { count: websiteVisits } = await adminSupabase
      .from('analytics_events')
      .select('*', { count: 'exact', head: true })
      .eq('lead_id', leadId)
      .eq('event_type', 'page_view')

    const totalInteractions = (emailInteractions || 0) + (demoRequests || 0) + (websiteVisits || 0)

    // Score based on interactions
    if (totalInteractions >= 10) {
      return 25
    } else if (totalInteractions >= 5) {
      return 20
    } else if (totalInteractions >= 3) {
      return 15
    } else if (totalInteractions >= 1) {
      return 10
    }

    return 0
  } catch (error) {
    console.error('[Lead Scoring] Error calculating engagement:', error)
    return 0
  }
}

/**
 * Calculate budget score (0-15 points)
 */
function calculateBudgetScore(lead: any): number {
  const budget = lead.estimated_budget || lead.budget_range || ''
  
  if (budget.includes('100000+') || budget.includes('100k+')) {
    return 15
  } else if (budget.includes('50000') || budget.includes('50k')) {
    return 12
  } else if (budget.includes('25000') || budget.includes('25k')) {
    return 8
  } else if (budget.includes('10000') || budget.includes('10k')) {
    return 5
  } else if (budget) {
    return 3
  }
  
  return 0
}

/**
 * Calculate urgency score (0-10 points)
 */
function calculateUrgencyScore(lead: any): number {
  const urgency = lead.urgency || lead.priority || ''
  const createdAt = new Date(lead.created_at)
  const daysSinceCreation = Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24))

  // High urgency keywords
  if (urgency.toLowerCase().includes('urgent') || urgency.toLowerCase().includes('asap')) {
    return 10
  } else if (urgency.toLowerCase().includes('high')) {
    return 8
  } else if (daysSinceCreation <= 1) {
    return 7 // Recent leads get higher urgency
  } else if (daysSinceCreation <= 3) {
    return 5
  } else if (daysSinceCreation <= 7) {
    return 3
  }

  return 0
}

/**
 * Calculate referral score (0-10 points)
 */
function calculateReferralScore(lead: any): number {
  // Check if lead came from a referral
  const source = lead.lead_source || lead.source || ''
  const referralId = lead.referral_id

  if (referralId) {
    return 10 // Direct referral
  } else if (source.toLowerCase().includes('referral')) {
    return 8
  } else if (source.toLowerCase().includes('partner')) {
    return 5
  }

  return 0
}

/**
 * Save lead score to database
 */
async function saveLeadScore(
  leadId: string,
  result: LeadScoreResult
): Promise<void> {
  try {
    // Get existing score for history
    const { data: existingScore } = await adminSupabase
      .from('sales_lead_scores')
      .select('total_score')
      .eq('lead_id', leadId)
      .single()

    // Upsert score
    const { error: upsertError } = await adminSupabase
      .from('sales_lead_scores')
      .upsert({
        lead_id: leadId,
        total_score: result.totalScore,
        score_breakdown: result.breakdown,
        firm_size_score: result.factors.firmSizeScore,
        practice_area_score: result.factors.practiceAreaScore,
        engagement_score: result.factors.engagementScore,
        budget_score: result.factors.budgetScore,
        urgency_score: result.factors.urgencyScore,
        referral_score: result.factors.referralScore,
        last_calculated_at: new Date().toISOString(),
        calculation_method: 'automated'
      }, {
        onConflict: 'lead_id'
      })

    if (upsertError) {
      throw upsertError
    }

    // Save to history if score changed
    if (!existingScore || existingScore.total_score !== result.totalScore) {
      await adminSupabase
        .from('sales_lead_score_history')
        .insert({
          lead_id: leadId,
          previous_score: existingScore?.total_score || null,
          new_score: result.totalScore,
          change_reason: 'Automated recalculation',
          calculation_method: 'automated'
        })
    }
  } catch (error) {
    console.error('[Lead Scoring] Error saving score:', error)
    throw error
  }
}

/**
 * Get lead score
 */
export async function getLeadScore(leadId: string): Promise<LeadScoreResult | null> {
  try {
    const { data: score, error } = await adminSupabase
      .from('sales_lead_scores')
      .select('*')
      .eq('lead_id', leadId)
      .single()

    if (error || !score) {
      return null
    }

    return {
      totalScore: score.total_score,
      scoreCategory: score.score_category as 'A' | 'B' | 'C' | 'F',
      breakdown: score.score_breakdown || {},
      factors: {
        firmSizeScore: score.firm_size_score || 0,
        practiceAreaScore: score.practice_area_score || 0,
        engagementScore: score.engagement_score || 0,
        budgetScore: score.budget_score || 0,
        urgencyScore: score.urgency_score || 0,
        referralScore: score.referral_score || 0
      }
    }
  } catch (error) {
    console.error('[Lead Scoring] Error getting score:', error)
    return null
  }
}

/**
 * Recalculate scores for all leads (batch operation)
 */
export async function recalculateAllLeadScores(limit: number = 100): Promise<number> {
  try {
    const { data: leads, error } = await adminSupabase
      .from('sales_leads')
      .select('lead_id')
      .limit(limit)

    if (error || !leads) {
      throw error
    }

    let recalculated = 0
    for (const lead of leads) {
      try {
        await calculateLeadScore(lead.lead_id)
        recalculated++
      } catch (error) {
        console.error(`[Lead Scoring] Error recalculating lead ${lead.lead_id}:`, error)
      }
    }

    return recalculated
  } catch (error) {
    console.error('[Lead Scoring] Error in batch recalculation:', error)
    throw error
  }
}

