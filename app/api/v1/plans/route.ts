import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/plans
 * Get all available subscription plans
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const searchParams = request.nextUrl.searchParams
    const activeOnly = searchParams.get('active_only') !== 'false'

    let query = adminSupabase
      .from('pricing_tiers')
      .select('*')
      .is('deleted_at', null)
      .order('tier_level', { ascending: true })

    if (activeOnly) {
      query = query.eq('is_active', true)
    }

    const { data: plans, error } = await query

    if (error) {
      logger.error('Error fetching plans:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ plans: plans?.map((plan: any) => ({
        plan_id: plan.plan_id,
        plan_name: plan.plan_name,
        plan_slug: plan.plan_slug,
        tier_name: plan.tier_name,
        tier_level: plan.tier_level,
        base_price_monthly: parseFloat(String(plan.base_price_monthly)),
        plan_description: plan.plan_description,
        max_monthly_calls: plan.max_monthly_calls,
        max_users: plan.max_users,
        max_storage_gb: plan.max_storage_gb,
        module_intake_enabled: plan.module_intake_enabled,
        module_draft_enabled: plan.module_draft_enabled,
        module_settle_enabled: plan.module_settle_enabled,
        module_connect_enabled: plan.module_connect_enabled,
       })) || [],
    })
  } catch (error: any) {
    logger.error('Error fetching plans:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

