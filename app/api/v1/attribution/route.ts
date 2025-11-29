/**
 * GET /api/v1/attribution
 * Get attribution analytics for tenants
 * 
 * Fetches attribution data from Tenant App databases
 */

import { NextRequest } from 'next/server'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id') // Required: filter by tenant
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const attributionType = searchParams.get('attribution_type') || 'last_touch'
    const groupBy = searchParams.get('group_by') || 'source'
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('tenant_id query parameter is required')
    }

    // Build query string
    const queryParams = new URLSearchParams({
      tenant_id: tenantId,
      attribution_type: attributionType,
      group_by: groupBy,
      limit: limit.toString(),
      offset: offset.toString()
    })

    if (startDate) queryParams.append('start_date', startDate)
    if (endDate) queryParams.append('end_date', endDate)

    // Fetch from Tenant App
    const result = await callTenantAppAPI(
      tenantId,
      `/api/v1/attribution/tenant?${queryParams.toString()}`,
      { method: 'GET' }
    )

    if (!result.success) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return NextResponse.json({
      attribution_data: result.data?.attribution_data || [],
      total: result.data?.total || 0,
      limit: result.data?.limit || limit,
      offset: result.data?.offset || offset,
      attribution_type: result.data?.attribution_type || attributionType,
      group_by: result.data?.group_by || groupBy,
      date_range: result.data?.date_range || {}
    })
  } catch (error: any) {
    logger.error('Unexpected error in GET /api/v1/attribution:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
  })
)

