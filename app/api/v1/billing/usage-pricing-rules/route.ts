import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/billing/usage-pricing-rules
 * Get all usage pricing rules
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const planId = searchParams.get('plan_id')
    const metricType = searchParams.get('metric_type')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('billing_usage_pricing_rules')
      .select(`
        *,
        pricing_tiers:tier_id (
          tier_id,
          tier_name,
          tier_code
        )
      `)
      .order('created_at', { ascending: false })

    if (planId) {
      query = query.eq('plan_id', planId)
    }
    if (metricType) {
      query = query.eq('metric_type', metricType)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching usage pricing rules:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ rules: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/usage-pricing-rules:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/billing/usage-pricing-rules
 * Create new usage pricing rule
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      plan_id,
      metric_type,
      pricing_model,
      base_price_per_unit,
      included_units = 0,
      tier_1_max,
      tier_1_price,
      tier_2_max,
      tier_2_price,
      tier_3_price,
      effective_date,
      expires_date
    } = body

    if (!plan_id || !metric_type || !pricing_model || !base_price_per_unit) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: plan_id, metric_type, pricing_model, base_price_per_unit')
    }

    const { data, error } = await adminSupabase
      .from('billing_usage_pricing_rules')
      .insert({
        plan_id,
        metric_type,
        pricing_model,
        base_price_per_unit,
        included_units,
        tier_1_max,
        tier_1_price,
        tier_2_max,
        tier_2_price,
        tier_3_price,
        effective_date: effective_date || new Date().toISOString().split('T')[0],
        expires_date,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating usage pricing rule:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ rule: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/billing/usage-pricing-rules:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

