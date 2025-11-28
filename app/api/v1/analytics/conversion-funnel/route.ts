/**
 * GET /api/v1/analytics/conversion-funnel
 * Get conversion funnel data
 * 
 * Fetches conversion funnel from Tenant App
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
      `/api/v1/analytics/tenant/conversion-funnel?${queryParams.toString()}`,
      { method: 'GET' }
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch conversion funnel' },
        { status: 500 }
      )
    }

    return NextResponse.json(result.data || {})
  } catch (error: any) {
    console.error('Unexpected error in GET /api/v1/analytics/conversion-funnel:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

