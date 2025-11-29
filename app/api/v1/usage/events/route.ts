import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/usage/events
 * Receives usage events from Tenant App for billing and analytics
 * 
 * Authentication: Bearer {tenant_api_key} | X-TrueVow-API-Key: {api_key}
 * 
 * Event Types (from API contracts):
 * - call_completed - Call finished (free)
 * - qualified_lead - Lead qualified (free, bookings are charged)
 * - intake_session_completed - Intake session finished (free)
 * - booking_created - Qualified booking created ($99 charge)
 * - sms_sent - SMS sent ($0.01 charge)
 * - email_sent - Email sent ($0.0001 charge)
 * - certificate_generated - Certificate created (free)
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    // NOTE: Implement API key authentication
    // const apiKey = request.headers.get('Authorization')?.replace('Bearer ', '') || 
    //                request.headers.get('X-TrueVow-API-Key')
    // if (!apiKey) {
    //   return ApiErrors.UNAUTHORIZED('Unauthorized')
    // }

    const body = await request.json()
    const {
      event_id,
      tenant_id,
      event_type,
      event_category,
      event_channel,
      resource_id,
      quantity,
      amount,
      is_free,
      metadata,
      recorded_at,
    } = body

    // Validation
    if (!tenant_id || !event_type || !event_category || !recorded_at) {
      return NextResponse.json(
        {
          error: 'Missing required fields: tenant_id, event_type, event_category, recorded_at',
        },
        { status: 400 }
      )
    }

    // Validate event type
    const validEventTypes = [
      'call_completed',
      'qualified_lead',
      'intake_session_completed',
      'booking_created',
      'sms_sent',
      'email_sent',
      'certificate_generated',
    ]

    if (!validEventTypes.includes(event_type)) {
      return NextResponse.json(
        { error: `Invalid event_type. Must be one of: ${validEventTypes.join(', ')}` },
        { status: 400 }
      )
    }

    // Validate event category
    const validCategories = ['calls', 'bookings', 'messages', 'verification']
    if (!validCategories.includes(event_category)) {
      return NextResponse.json(
        { error: `Invalid event_category. Must be one of: ${validCategories.join(', ')}` },
        { status: 400 }
      )
    }

    // Determine module from event type
    let module = 'intake'
    if (event_type === 'booking_created') {
      module = 'intake'
    } else if (event_type.startsWith('draft_')) {
      module = 'draft'
    } else if (event_type.startsWith('settle_')) {
      module = 'settle'
    } else if (event_type.startsWith('connect_')) {
      module = 'connect'
    }

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenant_id)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found')
    }

    // Insert usage event
    const { data: event, error: insertError } = await adminSupabase
      .from('billing_usage_events')
      .insert({
        event_id: event_id || undefined, // Use provided event_id or generate
        tenant_id,
        event_type,
        event_category,
        event_channel: event_channel || null,
        resource_id: resource_id || null,
        module,
        quantity: quantity || 1,
        amount: amount || 0,
        is_free: is_free !== undefined ? is_free : (amount === 0 || amount === null),
        metadata: metadata || {},
        timestamp: recorded_at,
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (insertError) {
      logger.error('Error inserting usage event:', insertError)
      throw ApiErrors.INTERNAL_ERROR()
    }

    // Determine if billing is applicable
    const billingApplicable = !is_free && amount > 0

    return createSuccessResponse({ event_id: event.event_id,
      status: 'recorded',
      billing_applicable: billingApplicable,
     })
  } catch (error: any) {
    logger.error('Error processing usage event:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

