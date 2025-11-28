import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/tenants/{tenant_id}/phone-numbers
 * Get tenant phone number mappings
 * 
 * This endpoint is used by Tenant App to identify which tenant an incoming call belongs to
 * by matching the "To" phone number.
 * 
 * Authentication: Bearer {tenant_api_key} (to be implemented)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const tenantId = params.tenant_id

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Fetch phone numbers for this tenant
    const { data: phoneNumbers, error: phoneError } = await adminSupabase
      .from('tenant_phone_numbers')
      .select('phone_number, is_primary, assigned_at')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('is_primary', { ascending: false })
      .order('assigned_at', { ascending: false })

    if (phoneError) {
      console.error('Error fetching phone numbers:', phoneError)
      return NextResponse.json({ error: phoneError.message }, { status: 500 })
    }

    return NextResponse.json({
      tenant_id: tenantId,
      phone_numbers: (phoneNumbers || []).map((pn: any) => ({
        phone_number: pn.phone_number,
        is_primary: pn.is_primary || false,
        assigned_at: pn.assigned_at,
      })),
    })
  } catch (error: any) {
    console.error('Error fetching tenant phone numbers:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

