import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/billing/free-allocations
 * Create a free booking allocation (11 free bookings, founding member monthly, trial period)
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
      tenant_id,
      subscription_id,
      allocation_type,
      total_allocated,
      period_start_date,
      period_end_date,
      trial_days
    } = body

    if (!tenant_id || !allocation_type || !total_allocated || !period_start_date) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, allocation_type, total_allocated, period_start_date')
    }

    // Calculate trial end date if trial_days provided
    let trialStartDate = null
    let trialEndDate = null
    if (trial_days) {
      trialStartDate = period_start_date
      const start = new Date(period_start_date)
      start.setDate(start.getDate() + trial_days)
      trialEndDate = start.toISOString().split('T')[0]
    }

    const { data, error } = await adminSupabase
      .from('billing_free_allocations')
      .insert({
        tenant_id,
        subscription_id,
        allocation_type,
        total_allocated,
        period_start_date,
        period_end_date,
        trial_days,
        trial_start_date: trialStartDate,
        trial_end_date: trialEndDate,
        is_active: true,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating free allocation:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ allocation: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/billing/free-allocations:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * GET /api/v1/billing/free-allocations
 * Get free allocations for a tenant
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('billing_free_allocations')
      .select('*')
      .order('created_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching free allocations:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ allocations: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/free-allocations:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

