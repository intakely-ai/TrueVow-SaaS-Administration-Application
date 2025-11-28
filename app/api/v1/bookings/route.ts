/**
 * GET /api/v1/bookings
 * Get bookings for tenants
 * 
 * Fetches bookings from Tenant App databases
 */

import { NextRequest, NextResponse } from 'next/server'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id') // Required: filter by tenant
    const status = searchParams.get('status')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!tenantId) {
      return NextResponse.json(
        { error: 'tenant_id query parameter is required' },
        { status: 400 }
      )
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
      return NextResponse.json(
        { error: result.error || 'Failed to fetch bookings' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      bookings: result.data?.bookings || [],
      total: result.data?.total || 0,
      limit: result.data?.limit || limit,
      offset: result.data?.offset || offset
    })
  } catch (error: any) {
    console.error('Unexpected error in GET /api/v1/bookings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

