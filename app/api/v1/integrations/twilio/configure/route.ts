import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { configurePhoneNumberWebhook } from '@/lib/integrations/twilio/client'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/integrations/twilio/configure
 * 
 * Configure webhook URL for a tenant's phone number
 * 
 * Body:
 * {
 *   tenant_id: string
 *   phone_number?: string (optional, uses primary if not provided)
 *   webhook_url: string (e.g., 'https://tenant.truevow.law/webhooks/twilio/incoming')
 *   voice_method?: string (default: 'POST')
 * }
 */
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) {
  try {
    const body = await request.json()
    const { tenant_id, phone_number, webhook_url, voice_method = 'POST' } = body

    if (!tenant_id) {
      return NextResponse.json({ error: 'tenant_id is required' }, { status: 400 })
    }

    if (!webhook_url) {
      return NextResponse.json({ error: 'webhook_url is required' }, { status: 400 })
    }

    // Validate webhook URL format
    try {
      new URL(webhook_url)
    } catch {
      return NextResponse.json(
        { error: 'Invalid webhook_url format. Must be a valid URL.' },
        { status: 400 }
      )
    }

    // Find phone number record
    let phoneRecord
    if (phone_number) {
      const { data, error } = await adminSupabase
        .from('tenant_phone_numbers')
        .select('twilio_sid, phone_number, tenant_id')
        .eq('tenant_id', tenant_id)
        .eq('phone_number', phone_number)
        .is('deleted_at', null)
        .single()

      if (error || !data) {
        return NextResponse.json(
          { error: `Phone number ${phone_number} not found for tenant` },
          { status: 404 }
        )
      }
      phoneRecord = data
    } else {
      // Use primary phone number
      const { data, error } = await adminSupabase
        .from('tenant_phone_numbers')
        .select('twilio_sid, phone_number, tenant_id')
        .eq('tenant_id', tenant_id)
        .eq('is_primary', true)
        .is('deleted_at', null)
        .single()

      if (error || !data) {
        return NextResponse.json(
          { error: 'No primary phone number found for tenant' },
          { status: 404 }
        )
      }
      phoneRecord = data
    }

    // Verify tenant exists and is active
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, status')
      .eq('tenant_id', tenant_id)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    if (tenant.status !== 'active') {
      return NextResponse.json(
        { error: 'Tenant is not active' },
        { status: 403 }
      )
    }

    // Configure webhook in Twilio
    try {
      await configurePhoneNumberWebhook(
        phoneRecord.twilio_sid,
        webhook_url,
        voice_method
      )
    } catch (twilioError: any) {
      logger.error('Error configuring Twilio webhook:', twilioError)
      return NextResponse.json(
        {
          error: 'Failed to configure webhook in Twilio',
          details: twilioError.message,
        },
        { status: 500 }
      )
    }

    // Update database with webhook URL
    const { error: updateError } = await adminSupabase
      .from('tenant_phone_numbers')
      .update({
        webhook_url: webhook_url,
        webhook_method: voice_method,
        webhook_configured_at: new Date().toISOString(),
      })
      .eq('tenant_id', tenant_id)
      .eq('phone_number', phoneRecord.phone_number)

    if (updateError) {
      logger.error('Error updating webhook URL in database:', updateError)
      // Don't fail the request - Twilio is configured, DB update is secondary
    }

    return NextResponse.json({
      success: true,
      tenant_id: tenant_id,
      phone_number: phoneRecord.phone_number,
      webhook_url: webhook_url,
      voice_method: voice_method,
      configured_at: new Date().toISOString(),
    })
  } catch (error: any) {
    logger.error('Error configuring webhook:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/v1/integrations/twilio/configure
 * 
 * Get current webhook configuration for a tenant's phone number
 * 
 * Query params:
 *   tenant_id: string (required)
 *   phone_number?: string (optional, uses primary if not provided)
 */
const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});

export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenant_id = searchParams.get('tenant_id')
    const phone_number = searchParams.get('phone_number')

    if (!tenant_id) {
      return NextResponse.json({ error: 'tenant_id is required' }, { status: 400 })
    }

    // Find phone number record
    let query = adminSupabase
      .from('tenant_phone_numbers')
      .select('phone_number, webhook_url, webhook_method, webhook_configured_at, twilio_sid')
      .eq('tenant_id', tenant_id)
      .is('deleted_at', null)

    if (phone_number) {
      query = query.eq('phone_number', phone_number)
    } else {
      query = query.eq('is_primary', true)
    }

    const { data: phoneRecord, error } = await query.single()

    if (error || !phoneRecord) {
      return NextResponse.json(
        { error: 'Phone number not found for tenant' },
        { status: 404 }
      )
    }

    // Also get current configuration from Twilio
    let twilioConfig = null
    if (phoneRecord.twilio_sid) {
      try {
        const { getPhoneNumber } = await import('@/lib/integrations/twilio/client')
        const twilioData = await getPhoneNumber(phoneRecord.twilio_sid)
        twilioConfig = {
          voice_url: twilioData.voiceUrl || null,
          voice_method: twilioData.voiceMethod || null,
        }
      } catch (twilioError) {
        logger.error('Error fetching Twilio config:', twilioError)
        // Continue without Twilio data
      }
    }

    return NextResponse.json({
      tenant_id: tenant_id,
      phone_number: phoneRecord.phone_number,
      webhook_url: phoneRecord.webhook_url || null,
      webhook_method: phoneRecord.webhook_method || 'POST',
      configured_at: phoneRecord.webhook_configured_at || null,
      twilio_config: twilioConfig,
    })
  } catch (error: any) {
    logger.error('Error fetching webhook configuration:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

