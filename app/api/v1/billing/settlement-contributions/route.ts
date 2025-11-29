import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/billing/settlement-contributions
 * Submit settlement data contribution for Founding Member eligibility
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
      settlement_case_id,
      settlement_amount,
      settlement_date,
      practice_area,
      jurisdiction,
      anonymized_data
    } = body

    if (!tenant_id || !settlement_amount || !settlement_date) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, settlement_amount, settlement_date')
    }

    const { data, error } = await adminSupabase
      .from('billing_settlement_contributions')
      .insert({
        tenant_id,
        settlement_case_id,
        settlement_amount,
        settlement_date,
        practice_area,
        jurisdiction,
        is_anonymized: true,
        anonymized_data: anonymized_data || {},
        contribution_status: 'pending'
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating settlement contribution:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Update founding member status if applicable
    const { data: foundingMember } = await adminSupabase
      .from('sales_founding_members')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single()

    if (foundingMember) {
      await adminSupabase
        .from('sales_founding_members')
        .update({
          has_settlement_contribution: true,
          last_settlement_date: settlement_date,
          updated_at: new Date().toISOString()
        })
        .eq('founding_member_id', foundingMember.founding_member_id)
    }

    return createSuccessResponse({ contribution: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/billing/settlement-contributions:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * GET /api/v1/billing/settlement-contributions
 * Get settlement contributions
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
    const status = searchParams.get('contribution_status')

    let query = adminSupabase
      .from('billing_settlement_contributions')
      .select('*')
      .order('settlement_date', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (status) {
      query = query.eq('contribution_status', status)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching settlement contributions:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ contributions: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/settlement-contributions:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

