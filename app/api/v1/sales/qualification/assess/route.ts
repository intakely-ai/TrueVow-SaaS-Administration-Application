import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/sales/qualification/assess
 * Assess a lead's qualification score
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { lead_id, criteria_id, qualification_answers } = body

    if (!lead_id || !criteria_id || !qualification_answers) {
      return NextResponse.json(
        { error: 'Missing required fields: lead_id, criteria_id, qualification_answers' },
        { status: 400 }
      )
    }

    // Get criteria
    const { data: criteria, error: criteriaError } = await adminSupabase
      .from('sales_qualification_criteria')
      .select('*')
      .eq('criteria_id', criteria_id)
      .eq('is_active', true)
      .single()

    if (criteriaError || !criteria) {
      return NextResponse.json({ error: 'Qualification criteria not found' }, { status: 404 })
    }

    // Calculate score based on answers and scoring rules
    const scoringRules = criteria.scoring_rules as any
    const questions = criteria.qualification_questions as any[]
    let totalScore = 0
    let maxScore = 0

    for (const question of questions || []) {
      const answer = qualification_answers[question.field || question.question]
      const weight = question.weight || 0
      maxScore += weight

      if (answer !== undefined && answer !== null) {
        const rule = scoringRules?.[question.field || question.question]
        if (rule) {
          // Find matching score based on answer value
          for (const [condition, score] of Object.entries(rule)) {
            if (typeof condition === 'string' && typeof score === 'number') {
              // Simple condition matching (can be enhanced)
              if (condition.includes('>=') && answer >= parseFloat(condition.split('>=')[1])) {
                totalScore += score
                break
              } else if (condition.includes('<=') && answer <= parseFloat(condition.split('<=')[1])) {
                totalScore += score
                break
              } else if (condition === answer || condition === String(answer)) {
                totalScore += score
                break
              }
            }
          }
        } else {
          // Default scoring if no rule
          totalScore += weight * 0.5 // 50% of weight if answered
        }
      }
    }

    // Normalize to 0-100 scale
    const qualificationScore = maxScore > 0 ? (totalScore / maxScore) * 100 : 0
    const isQualified = qualificationScore >= (criteria.minimum_score || 70)

    // Create qualification record
    const { data: qualification, error: qualError } = await adminSupabase
      .from('sales_qualifications')
      .insert({
        lead_id,
        criteria_id,
        qualified_by: user.id,
        qualification_score: qualificationScore,
        qualification_answers
      })
      .select()
      .single()

    if (qualError) {
      logger.error('Error creating qualification:', qualError)
      return NextResponse.json({ error: qualError.message }, { status: 500 })
    }

    // Update qualification status
    await adminSupabase
      .from('sales_qualifications')
      .update({ is_qualified: isQualified })
      .eq('qualification_id', qualification.qualification_id)

    return NextResponse.json({
      qualification: {
        ...qualification,
        is_qualified: isQualified
      },
      score: qualificationScore,
      is_qualified: isQualified
    }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/qualification/assess:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

