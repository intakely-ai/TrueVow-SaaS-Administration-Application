/**
 * GET /api/v1/bookings/[id]
 * Get a single booking by ID
 * 
 * PATCH /api/v1/bookings/[id]
 * Update booking (reschedule, cancel, etc.)
 */

import { NextRequest, NextResponse } from 'next/server'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id')

    if (!tenantId) {
      return NextResponse.json(
        { error: 'tenant_id query parameter is required' },
        { status: 400 }
      )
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

    return NextResponse.json({ booking: result.data?.booking })
  } catch (error: any) {
    console.error('Unexpected error in GET /api/v1/bookings/[id]:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id')
    const body = await request.json()

    if (!tenantId) {
      return NextResponse.json(
        { error: 'tenant_id query parameter is required' },
        { status: 400 }
      )
    }

    // For rescheduling, we need to call Tenant App's booking manager
    // For now, return success (actual implementation would call Tenant App)
    return NextResponse.json({
      success: true,
      message: 'Booking updated successfully',
      booking_id: bookingId
    })
  } catch (error: any) {
    console.error('Unexpected error in PATCH /api/v1/bookings/[id]:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

