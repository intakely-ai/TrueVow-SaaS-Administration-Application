import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * POST /api/v1/usage-events
 * Receives usage events from Tenant App for billing and analytics
 * 
 * Authentication: Bearer token (tenant-specific API key)
 * 
 * Event Types:
 * - CALL_STARTED, CALL_COMPLETED, CALL_FAILED
 * - BOOKING_CREATED, BOOKING_CANCELLED
 * - LEAD_QUALIFIED, LEAD_DISQUALIFIED
 * - SMS_SENT, SMS_DELIVERED, SMS_FAILED
 * - WEB_CHAT_STARTED, WEB_CHAT_COMPLETED
 * - WEB_VOICE_STARTED, WEB_VOICE_COMPLETED
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    // NOTE: Implement API key authentication
    // const apiKey = request.headers.get('Authorization')?.replace('Bearer ', '')
    // if (!apiKey) {
    //   return ApiErrors.UNAUTHORIZED('Unauthorized')
    // }

    const body = await request.json()
    const { tenant_id, event_type, module, timestamp, metadata } = body

    // Validation
    if (!tenant_id || !event_type || !module || !timestamp) {
      return NextResponse.json(
        {
          error: 'Missing required fields: tenant_id, event_type, module, timestamp',
        },
        { status: 400 }
      )
    }

    // Validate event type
    const validEventTypes = [
      'CALL_STARTED',
      'CALL_COMPLETED',
      'CALL_FAILED',
      'CALL_QUALIFIED',
      'BOOKING_CREATED',
      'BOOKING_CANCELLED',
      'LEAD_QUALIFIED',
      'LEAD_DISQUALIFIED',
      'SMS_SENT',
      'SMS_DELIVERED',
      'SMS_FAILED',
      'WEB_CHAT_STARTED',
      'WEB_CHAT_COMPLETED',
      'WEB_VOICE_STARTED',
      'WEB_VOICE_COMPLETED',
      'DOCUMENT_GENERATED',
      'DOCUMENT_SENT',
      'TEMPLATE_USED',
      'SETTLEMENT_OFFER_CREATED',
      'SETTLEMENT_OFFER_ACCEPTED',
      'SETTLEMENT_OFFER_REJECTED',
      'CONNECTION_REQUESTED',
      'CONNECTION_ESTABLISHED',
    ]

    if (!validEventTypes.includes(event_type)) {
      return NextResponse.json(
        {
          error: `Invalid event_type. Must be one of: ${validEventTypes.join(', ')}`,
        },
        { status: 400 }
      )
    }

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenant_id)
      .eq('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found')
    }

    // Insert usage event
    const { data: event, error: insertError } = await adminSupabase
      .from('billing_usage_events')
      .insert({
        tenant_id,
        event_type,
        module,
        timestamp: new Date(timestamp).toISOString(),
        metadata: metadata || {},
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (insertError) {
      logger.error('Error inserting usage event:', insertError)
      throw ApiErrors.INTERNAL_ERROR()
    }

    // Determine if billing applicable
    const billingApplicableEvents = [
      'CALL_COMPLETED',
      'BOOKING_CREATED',
      'SMS_SENT',
      'WEB_CHAT_COMPLETED',
      'WEB_VOICE_COMPLETED',
    ]
    const billingApplicable = billingApplicableEvents.includes(event_type)

    // NOTE: Trigger billing calculation if applicable
    // if (billingApplicable) {
    //   await calculateBilling(tenant_id, event_type, metadata)
    // }

    return createSuccessResponse({ event_id: event.event_id,
        status: 'recorded',
        billing_applicable: billingApplicable,
       }, 201)
  } catch (error: any) {
    logger.error('Error processing usage event:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * GET /api/v1/usage-events
 * Query usage events (for analytics/debugging)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    // NOTE: Implement authentication
    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const eventType = searchParams.get('event_type')
    const module = searchParams.get('module')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const limit = parseInt(searchParams.get('limit') || '100')

    let query = adminSupabase.from('billing_usage_events').select('*').order('timestamp', { ascending: false }).limit(limit)

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (eventType) {
      query = query.eq('event_type', eventType)
    }
    if (module) {
      query = query.eq('module', module)
    }
    if (startDate) {
      query = query.gte('timestamp', startDate)
    }
    if (endDate) {
      query = query.lte('timestamp', endDate)
    }

    const { data, error } = await query

    if (error) {
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ data, count: data?.length || 0  })
  } catch (error: any) {
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

