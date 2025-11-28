import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'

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
export async function POST(request: NextRequest) {
  try {
    // TODO: Implement API key authentication
    // const apiKey = request.headers.get('Authorization')?.replace('Bearer ', '')
    // if (!apiKey) {
    //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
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
      console.error('Error inserting usage event:', insertError)
      return NextResponse.json({ error: insertError.message }, { status: 500 })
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

    // TODO: Trigger billing calculation if applicable
    // if (billingApplicable) {
    //   await calculateBilling(tenant_id, event_type, metadata)
    // }

    return NextResponse.json(
      {
        event_id: event.event_id,
        status: 'recorded',
        billing_applicable: billingApplicable,
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error processing usage event:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/usage-events
 * Query usage events (for analytics/debugging)
 */
export async function GET(request: NextRequest) {
  try {
    // TODO: Implement authentication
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
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, count: data?.length || 0 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

