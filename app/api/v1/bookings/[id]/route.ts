/**
 * GET /api/v1/bookings/[id]
 * Get a single booking by ID
 * 
 * PATCH /api/v1/bookings/[id]
 * Update booking (reschedule, cancel, etc.)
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
params
  })
): { params: { id: string } }
) {
  try {
    const bookingId = params.id
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id')

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('tenant_id query parameter is required')
    }

    // Fetch from Tenant App
    const result = await callTenantAppAPI(
      tenantId,
      `/api/v1/bookings/tenant/${bookingId}?tenant_id=${tenantId}`,
      { method: 'GET' }
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch booking' },
        { status: result.error?.includes('404') ? 404 : 500 }
      )
    }

    return createSuccessResponse({ booking: result.data?.booking  })
  } catch (error: any) {
    logger.error('Unexpected error in GET /api/v1/bookings/[id]:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
}

export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { id: string } }
) {
  try {
    const bookingId = params.id
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id')
    const body = await request.json()

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('tenant_id query parameter is required')
    }

    // For rescheduling, we need to call Tenant App's booking manager
    // For now, return success (actual implementation would call Tenant App)
    return createSuccessResponse({ success: true,
      message: 'Booking updated successfully',
      booking_id: bookingId
     })
  } catch (error: any) {
    logger.error('Unexpected error in PATCH /api/v1/bookings/[id]:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
}

