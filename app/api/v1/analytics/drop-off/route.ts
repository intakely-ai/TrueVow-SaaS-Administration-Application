/**
 * GET /api/v1/analytics/drop-off
 * Get drop-off analysis
 * 
 * Fetches drop-off data from Tenant App
 */

import { NextRequest, NextResponse } from 'next/server'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!tenantId) {
      return NextResponse.json(
        { error: 'tenant_id query parameter is required' },
        { status: 400 }
      )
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
      `/api/v1/analytics/tenant/drop-off?${queryParams.toString()}`,
      { method: 'GET' }
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch drop-off analysis' },
        { status: 500 }
      )
    }

    return NextResponse.json(result.data || {})
  } catch (error: any) {
    console.error('Unexpected error in GET /api/v1/analytics/drop-off:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

