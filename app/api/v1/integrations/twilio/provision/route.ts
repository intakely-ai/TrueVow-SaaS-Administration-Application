import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { provisionPhoneNumberForTenant } from '@/lib/integrations/twilio/provisioning'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/integrations/twilio/provision
 * 
 * Provision a phone number for a tenant
 * 
 * Body:
 * {
 *   tenant_id: string
 *   state?: string (default: 'US')
 *   area_code?: string
 *   webhook_base_url?: string (e.g., 'https://tenant.truevow.law')
 *   friendly_name?: string
 * }
 */
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) {
  try {
    const body = await request.json()
    const { tenant_id, state, area_code, webhook_base_url, friendly_name } = body

    if (!tenant_id) {
      return NextResponse.json({ error: 'tenant_id is required' }, { status: 400 })
    }

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, slug')
      .eq('tenant_id', tenant_id)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Provision phone number
    const result = await provisionPhoneNumberForTenant({
      tenantId: tenant_id,
      state: state || 'US',
      areaCode: area_code,
      webhookBaseUrl: webhook_base_url,
      friendlyName: friendly_name,
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to provision phone number' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      phone_number: result.phoneNumber,
      twilio_sid: result.twilioSid,
      tenant_id: tenant_id,
    })
  } catch (error: any) {
    logger.error('Error provisioning phone number:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

