import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'

/**
 * GET /api/v1/leads
 * Get all leads (with optional filters)
 * 
 * Fetches leads from Tenant App databases (per-tenant data)
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id') // Optional: filter by tenant
    const stage = searchParams.get('stage')
    const source = searchParams.get('source')
    const owner = searchParams.get('owner')
    const search = searchParams.get('search')
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

    // If tenant_id provided, fetch from that tenant's app
    if (tenantId) {
      const result = await callTenantAppAPI(
        tenantId,
        `/api/v1/leads/tenant?tenant_id=${tenantId}&limit=${limit}&offset=${offset}${stage ? `&status=${stage}` : ''}${source ? `&practice_area=${source}` : ''}`,
        { method: 'GET' }
      )

      if (!result.success) {
        return NextResponse.json({ error: result.error || 'Failed to fetch leads' }, { status: 500 })
      }

      return NextResponse.json({
        leads: result.data?.leads || [],
        total: result.data?.total || 0,
        limit: result.data?.limit || limit,
        offset: result.data?.offset || offset
      })
    }

    // If no tenant_id, fetch from all tenants (aggregate)
    // Get all active tenants
    const { data: tenants, error: tenantsError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('status', 'active')
      .is('deleted_at', null)

    if (tenantsError) {
      console.error('Error fetching tenants:', tenantsError)
      return NextResponse.json({ error: tenantsError.message }, { status: 500 })
    }

    // Fetch leads from each tenant app
    const allLeads: any[] = []
    const tenantPromises = (tenants || []).map(async (tenant) => {
      const result = await callTenantAppAPI(
        tenant.tenant_id,
        `/api/v1/leads/tenant?tenant_id=${tenant.tenant_id}&limit=${limit}&offset=${offset}${stage ? `&status=${stage}` : ''}`,
        { method: 'GET' }
      )

      if (result.success && result.data?.leads) {
        allLeads.push(...result.data.leads)
      }
    })

    await Promise.all(tenantPromises)

    // Apply client-side filters (search, owner) if needed
    let filteredLeads = allLeads
    if (search) {
      const searchLower = search.toLowerCase()
      filteredLeads = filteredLeads.filter(lead =>
        (lead.first_name?.toLowerCase().includes(searchLower)) ||
        (lead.last_name?.toLowerCase().includes(searchLower)) ||
        (lead.email?.toLowerCase().includes(searchLower)) ||
        (lead.phone?.includes(search))
      )
    }

    // Sort by created_at descending
    filteredLeads.sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime()
      const dateB = new Date(b.created_at || 0).getTime()
      return dateB - dateA
    })

    return NextResponse.json({
      leads: filteredLeads.slice(offset, offset + limit),
      total: filteredLeads.length,
      limit,
      offset
    })
  } catch (error: any) {
    console.error('Unexpected error in GET /api/v1/leads:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/leads
 * Create a new lead
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate required fields
    if (!body.firm || !body.contactName) {
      return NextResponse.json({ error: 'Firm name and contact name are required' }, { status: 400 })
    }

    const leadData = {
      firm_name: body.firm,
      contact_name: body.contactName,
      email: body.email || null,
      phone: body.phone || null,
      source: body.source || 'website',
      pipeline_stage: body.stage || 'new',
      estimated_arr: body.value ? parseFloat(body.value.replace(/[^0-9.]/g, '')) : null,
      owner_id: body.owner || null,
      notes: body.notes || null,
    }

    const { data, error } = await adminSupabase
      .from('sales_leads')
      .insert([leadData])
      .select()
      .single()

    if (error) {
      console.error('Error creating lead:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ lead: data }, { status: 201 })
  } catch (error: any) {
    console.error('Unexpected error in POST /api/v1/leads:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/leads/[id]
 * Update a lead (especially stage)
 */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const leadId = params.id

    const { data, error } = await adminSupabase
      .from('sales_leads')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
      })
      .eq('lead_id', leadId)
      .select()
      .single()

    if (error) {
      console.error('Error updating lead:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ lead: data })
  } catch (error: any) {
    console.error('Unexpected error in PATCH /api/v1/leads:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

