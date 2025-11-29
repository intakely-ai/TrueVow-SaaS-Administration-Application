import { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { createOutcome, getUserOutcomes, getAtRiskOutcomes } from '@/lib/security/timeTracking/outcomeTracking'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/time-tracking/outcomes
 * Get all outcomes for the current user
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const atRisk = searchParams.get('at_risk') === 'true'

    let outcomes
    if (atRisk) {
      outcomes = await getAtRiskOutcomes(user.id)
    } else {
      outcomes = await getUserOutcomes(user.id, status || undefined, priority || undefined)
    }

    return createSuccessResponse({ outcomes  })
  } catch (error: any) {
    logger.error('Error getting outcomes:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/time-tracking/outcomes
 * Create a new outcome to track
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      outcomeType,
      outcomeTitle,
      outcomeDescription,
      targetValue,
      windowStartDate,
      windowEndDate,
      deadlineAt,
      priority,
      relatedTenantId,
      relatedTicketId,
      relatedProjectId,
      tags
    } = body

    if (!outcomeType || !outcomeTitle || !windowStartDate || !windowEndDate) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: outcomeType, outcomeTitle, windowStartDate, windowEndDate')
    }

    const outcome = await createOutcome(user.id, {
      outcomeType,
      outcomeTitle,
      outcomeDescription,
      targetValue,
      windowStartDate,
      windowEndDate,
      deadlineAt,
      priority,
      relatedTenantId,
      relatedTicketId,
      relatedProjectId,
      tags
    })

    if (!outcome) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ outcome  }, 201)
  } catch (error: any) {
    logger.error('Error creating outcome:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

