import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tenants/[tenant_id]/subscription
 * Get current subscription for a tenant
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data: subscription, error } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        pricing_tiers!inner(*)
      `)
      .eq('tenant_id', params.tenant_id)
      .eq('status', 'active')
      .is('deleted_at', null)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        throw ApiErrors.NOT_FOUND('No active subscription found')
      }
      logger.error('Error fetching subscription:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return NextResponse.json({
      subscription: {
        subscription_id: subscription.subscription_id,
        plan_id: subscription.plan_id,
        status: subscription.status,
        stripe_customer_id: subscription.stripe_customer_id,
        stripe_subscription_id: subscription.stripe_subscription_id,
        effective_price_monthly: parseFloat(String(subscription.effective_price_monthly || subscription.actual_price_monthly || 0)),
        billing_cycle_start: subscription.billing_cycle_start,
        billing_cycle_end: subscription.billing_cycle_end,
        next_billing_date: subscription.next_billing_date,
        plan: {
          plan_id: subscription.pricing_tiers.plan_id,
          plan_name: subscription.pricing_tiers.plan_name,
          plan_slug: subscription.pricing_tiers.plan_slug,
          tier_name: subscription.pricing_tiers.tier_name,
          base_price_monthly: parseFloat(String(subscription.pricing_tiers.base_price_monthly)),
          max_monthly_calls: subscription.pricing_tiers.max_monthly_calls,
          max_users: subscription.pricing_tiers.max_users,
          max_storage_gb: subscription.pricing_tiers.max_storage_gb,
        },
      },
    })
  } catch (error: any) {
    logger.error('Error fetching subscription:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

