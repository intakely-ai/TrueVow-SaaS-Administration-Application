import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'

/**
 * PATCH /api/v1/leads/[id]
 * Update a lead (especially stage)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const leadId = params.id

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Map frontend field names to database field names
    if (body.stage !== undefined) {
      updateData.pipeline_stage = body.stage
    }
    if (body.firm !== undefined) {
      updateData.firm_name = body.firm
    }
    if (body.contactName !== undefined) {
      updateData.contact_name = body.contactName
    }
    if (body.email !== undefined) {
      updateData.email = body.email
    }
    if (body.phone !== undefined) {
      updateData.phone = body.phone
    }
    if (body.source !== undefined) {
      updateData.source = body.source
    }
    if (body.value !== undefined) {
      updateData.estimated_arr = body.value ? parseFloat(body.value.replace(/[^0-9.]/g, '')) : null
    }
    if (body.owner !== undefined) {
      updateData.owner_id = body.owner
    }
    if (body.notes !== undefined) {
      updateData.notes = body.notes
    }

    const { data, error } = await adminSupabase
      .from('sales_leads')
      .update(updateData)
      .eq('lead_id', leadId)
      .select()
      .single()

    if (error) {
      console.error('Error updating lead:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    return NextResponse.json({ lead: data })
  } catch (error: any) {
    console.error('Unexpected error in PATCH /api/v1/leads/[id]:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/leads/[id]
 * Get a single lead by ID (with full transcript and answers)
 * 
 * Fetches from Tenant App database
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const leadId = params.id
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
      `/api/v1/leads/tenant/${leadId}?tenant_id=${tenantId}`,
      { method: 'GET' }
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch lead' },
        { status: result.error?.includes('404') ? 404 : 500 }
      )
    }

    return NextResponse.json({ lead: result.data?.lead })
  } catch (error: any) {
    console.error('Unexpected error in GET /api/v1/leads/[id]:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

