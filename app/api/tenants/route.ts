import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { logger } from '@/lib/api/logger'
import { z } from 'zod'

// GET /api/tenants - List all tenants
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = adminSupabase
      .from('core_tenants')
      .select('*')
      .eq('deleted_at', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ data, count: data?.length || 0  })
  } catch (error: any) {
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

// POST /api/tenants - Create a new tenant
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      firm_name,
      slug,
      primary_contact_email,
      primary_contact_phone,
      primary_county,
      primary_state,
      firm_type,
      status,
    } = body

    // Validate required fields
    if (!firm_name || !slug || !primary_contact_email) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: firm_name, slug, primary_contact_email')
    }

    // Create tenant
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .insert({
        firm_name,
        slug,
        primary_contact_email,
        primary_contact_phone,
        primary_county,
        primary_state,
        firm_type: firm_type || 'small_firm',
        status: status || 'trial',
        trial_start_date: status === 'trial' ? new Date().toISOString().split('T')[0] : null,
        trial_end_date: status === 'trial' 
          ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          : null,
        created_by: user.id,
      })
      .select()
      .single()

    if (tenantError) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    // Create trial subscription if status is trial
    if (status === 'trial') {
      const { data: trialPlan } = await adminSupabase
        .from('pricing_tiers')
        .select('tier_id')
        .eq('tier_code', 'free_trial')
        .single()

      if (trialPlan) {
        await adminSupabase
          .from('pricing_subscriptions')
          .insert({
            tenant_id: tenant.tenant_id,
            pricing_tier_id: trialPlan.tier_id,
            status: 'active',
            billing_cycle_start: new Date().toISOString().split('T')[0],
            billing_cycle_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            price_per_booking: 0,
            created_by: user.id,
          })
      }
    }

    return createSuccessResponse({ data: tenant  }, 201)
  } catch (error: any) {
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

