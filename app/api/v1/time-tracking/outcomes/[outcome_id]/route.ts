import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { updateOutcomeProgress } from '@/lib/security/timeTracking/outcomeTracking'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/outcomes/[outcome_id]
 * Get a specific outcome
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { outcome_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data, error } = await adminSupabase
      .from('system_outcome_tracking')
      .select('*')
      .eq('outcome_id', params.outcome_id)
      .eq('user_id', user.id)
      .single()

    if (error || !data) {
      throw ApiErrors.NOT_FOUND('Outcome not found')
    }

    return createSuccessResponse({ outcome: data  })
  } catch (error: any) {
    logger.error('Error getting outcome:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * PATCH /api/v1/time-tracking/outcomes/[outcome_id]
 * Update outcome progress or details
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { outcome_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const { currentValue, targetValue, status, priority, deadlineAt } = body

    // Update progress if currentValue provided
    if (currentValue !== undefined) {
      const outcome = await updateOutcomeProgress(params.outcome_id, currentValue)
      if (!outcome) {
        throw ApiErrors.INTERNAL_ERROR()
      }
      return createSuccessResponse({ outcome  })
    }

    // Update other fields
    const updates: any = {}
    if (targetValue !== undefined) updates.target_value = targetValue
    if (status !== undefined) updates.status = status
    if (priority !== undefined) updates.priority = priority
    if (deadlineAt !== undefined) updates.deadline_at = deadlineAt
    updates.updated_at = new Date().toISOString()

    const { data, error } = await adminSupabase
      .from('system_outcome_tracking')
      .update(updates)
      .eq('outcome_id', params.outcome_id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error || !data) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ outcome: data  })
  } catch (error: any) {
    logger.error('Error updating outcome:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

