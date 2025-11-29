/**
 * GET /api/v1/bookings
 * Get bookings for tenants
 * 
 * Fetches bookings from Tenant App databases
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
    const tenantId = searchParams.get('tenant_id') // Required: filter by tenant
    const status = searchParams.get('status')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('tenant_id query parameter is required')
    }

    // Build query string
    const queryParams = new URLSearchParams({
      tenant_id: tenantId,
      limit: limit.toString(),
      offset: offset.toString()
    })

    if (status) queryParams.append('status', status)
    if (startDate) queryParams.append('start_date', startDate)
    if (endDate) queryParams.append('end_date', endDate)

    // Fetch from Tenant App
    const result = await callTenantAppAPI(
      tenantId,
      `/api/v1/bookings/tenant?${queryParams.toString()}`,
      { method: 'GET' }
    )

    if (!result.success) {
      throw ApiErrors.INTERNAL_ERROR()
    }

    // Extract data from result
    const bookings = result.data?.bookings || result.data || []
    const total = result.data?.total || bookings.length
    const resultOffset = result.data?.offset || offset

    return createPaginatedResponse(bookings, total, limit, resultOffset)
  } catch (error: any) {
    logger.error('Unexpected error in GET /api/v1/bookings:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
  })
)

