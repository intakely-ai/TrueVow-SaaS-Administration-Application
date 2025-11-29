import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';

/**
 * GET /api/v1/integrations/twilio/phone/{phone_number}
 * 
 * Find tenant by phone number (reverse lookup)
 * 
 * This endpoint is used by Tenant App to identify which tenant an incoming call belongs to
 * by matching the "To" phone number from Twilio webhook.
 * 
 * Authentication: Bearer {tenant_api_key} (to be implemented)
 */
export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { phone_number: string } }
) {
  try {
    const phoneNumber = decodeURIComponent(params.phone_number)

    // Normalize phone number (remove spaces, dashes, etc.)
    const normalizedPhone = phoneNumber.replace(/[\s\-\(\)]/g, '')

    // Find tenant by phone number
    const { data: phoneRecord, error: phoneError } = await adminSupabase
      .from('tenant_phone_numbers')
      .select('tenant_id, phone_number, is_primary')
      .or(`phone_number.eq.${phoneNumber},phone_number.eq.${normalizedPhone}`)
      .is('deleted_at', null)
      .order('is_primary', { ascending: false })
      .limit(1)
      .single()

    if (phoneError || !phoneRecord) {
      // Try with +1 prefix if not present
      const withPrefix = normalizedPhone.startsWith('+1') 
        ? normalizedPhone 
        : `+1${normalizedPhone}`
      
      const { data: phoneRecord2 } = await adminSupabase
        .from('tenant_phone_numbers')
        .select('tenant_id, phone_number, is_primary')
        .eq('phone_number', withPrefix)
        .is('deleted_at', null)
        .single()

      if (!phoneRecord2) {
        return NextResponse.json(
          { error: 'Phone number not found' },
          { status: 404 }
        )
      }

      // Verify tenant is active
      const { data: tenant } = await adminSupabase
        .from('core_tenants')
        .select('tenant_id, firm_name, status')
        .eq('tenant_id', phoneRecord2.tenant_id)
        .is('deleted_at', null)
        .single()

      if (!tenant || tenant.status !== 'active') {
        return NextResponse.json(
          { error: 'Tenant not active' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        tenant_id: phoneRecord2.tenant_id,
        phone_number: phoneRecord2.phone_number,
        is_primary: phoneRecord2.is_primary || false,
        firm_name: tenant.firm_name,
      })
    }

    // Verify tenant is active
    const { data: tenant } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name, status')
      .eq('tenant_id', phoneRecord.tenant_id)
      .is('deleted_at', null)
      .single()

    if (!tenant || tenant.status !== 'active') {
      return NextResponse.json(
        { error: 'Tenant not active' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      tenant_id: phoneRecord.tenant_id,
      phone_number: phoneRecord.phone_number,
      is_primary: phoneRecord.is_primary || false,
      firm_name: tenant.firm_name,
    })
  } catch (error: any) {
    logger.error('Error looking up phone number:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

