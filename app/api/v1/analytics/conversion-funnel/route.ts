/**
 * GET /api/v1/analytics/conversion-funnel
 * Get conversion funnel data
 * 
 * Fetches conversion funnel from Tenant App
 */

import { NextRequest } from 'next/server'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('tenant_id query parameter is required')
    }

    // Build query string
    const queryParams = new URLSearchParams({
      tenant_id: tenantId
    })

    if (startDate) queryParams.append('start_date', startDate)
    if (endDate) queryParams.append('end_date', endDate)

    // Fetch from Tenant App
    const result = await callTenantAppAPI(
      tenantId,
      `/api/v1/analytics/tenant/conversion-funnel?${queryParams.toString()}`,
      { method: 'GET' }
    )

    if (!result.success) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    return NextResponse.json(result.data || {})
  } catch (error: any) {
    logger.error('Unexpected error in GET /api/v1/analytics/conversion-funnel:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
  })
)

