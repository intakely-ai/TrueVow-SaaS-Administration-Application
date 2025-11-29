import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tenants/[tenant_id]
 * Get a single tenant with full details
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

    const { data: tenant, error } = await adminSupabase
      .from('core_tenants')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .is('deleted_at', null)
      .single()

    if (error || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found')
    }

    // Fetch subscription
    const { data: subscription } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        pricing_tier:pricing_tiers(*)
      `)
      .eq('tenant_id', params.tenant_id)
      .eq('status', 'active')
      .single()

    // Fetch usage metrics
    const currentMonthStart = new Date()
    currentMonthStart.setDate(1)
    currentMonthStart.setHours(0, 0, 0, 0)

    const { data: usageMetrics } = await adminSupabase
      .from('usage_metrics')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .gte('metric_date', currentMonthStart.toISOString().split('T')[0])
      .order('metric_date', { ascending: false })

    const currentMonthCalls = usageMetrics?.reduce((sum: number, m: any) => sum + (m.calls_handled || 0), 0) || 0
    const currentMonthBookings = usageMetrics?.reduce((sum: number, m: any) => sum + (m.bookings_created || 0), 0) || 0

    return NextResponse.json({
      tenant: {
        ...tenant,
        subscription,
        usage: {
          currentMonthCalls,
          currentMonthBookings,
          metrics: usageMetrics || [],
        },
      },
    })
  } catch (error: any) {
    logger.error('Error fetching tenant:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * PUT /api/v1/tenants/[tenant_id]
 * Update a tenant
 */
export const PUT = withErrorHandler(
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

    const body = await request.json()
    const {
      firm_name,
      firm_legal_name,
      slug,
      primary_contact_name,
      primary_contact_email,
      primary_contact_phone,
      street_address,
      city,
      state_code,
      zip_code,
      country,
      practice_areas,
      account_status,
      region,
    } = body

    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (firm_name !== undefined) updateData.firm_name = firm_name
    if (firm_legal_name !== undefined) updateData.firm_legal_name = firm_legal_name
    if (slug !== undefined) updateData.slug = slug
    if (primary_contact_name !== undefined) updateData.primary_contact_name = primary_contact_name
    if (primary_contact_email !== undefined) updateData.primary_contact_email = primary_contact_email
    if (primary_contact_phone !== undefined) updateData.primary_contact_phone = primary_contact_phone
    if (street_address !== undefined) updateData.street_address = street_address
    if (city !== undefined) updateData.city = city
    if (state_code !== undefined) updateData.state_code = state_code
    if (zip_code !== undefined) updateData.zip_code = zip_code
    if (country !== undefined) updateData.country = country
    if (practice_areas !== undefined) updateData.practice_areas = practice_areas
    if (account_status !== undefined) updateData.account_status = account_status
    if (region !== undefined) updateData.region = region

    const { data: tenant, error } = await adminSupabase
      .from('core_tenants')
      .update(updateData)
      .eq('tenant_id', params.tenant_id)
      .select()
      .single()

    if (error) {
      logger.error('Error updating tenant:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ tenant  })
  } catch (error: any) {
    logger.error('Error updating tenant:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * DELETE /api/v1/tenants/[tenant_id]
 * Soft delete a tenant
 */
export const DELETE = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { error } = await adminSupabase
      .from('core_tenants')
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('tenant_id', params.tenant_id)

    if (error) {
      logger.error('Error deleting tenant:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ success: true  })
  } catch (error: any) {
    logger.error('Error deleting tenant:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}


