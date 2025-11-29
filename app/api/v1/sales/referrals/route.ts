import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/sales/referrals
 * Create a referral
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
      referrer_tenant_id,
      referred_email,
      referred_name,
      referral_source
    } = body

    if (!referrer_tenant_id || !referred_email) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: referrer_tenant_id, referred_email')
    }

    // Generate unique referral code
    const referralCode = `REF-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`

    const { data, error } = await adminSupabase
      .from('sales_referrals')
      .insert({
        referrer_tenant_id,
        referred_email,
        referred_name,
        referral_code: referralCode,
        referral_source: referral_source || 'direct',
        referral_status: 'pending'
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating referral:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ referral: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/referrals:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * GET /api/v1/sales/referrals
 * Get referrals
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const referrerTenantId = searchParams.get('referrer_tenant_id')
    const referralStatus = searchParams.get('referral_status')

    let query = adminSupabase
      .from('sales_referrals')
      .select('*')
      .order('created_at', { ascending: false })

    if (referrerTenantId) {
      query = query.eq('referrer_tenant_id', referrerTenantId)
    }
    if (referralStatus) {
      query = query.eq('referral_status', referralStatus)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching referrals:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ referrals: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/referrals:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

