import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/analytics/usage-events
 * Get aggregated usage events for analytics dashboard
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const module = searchParams.get('module') // 'all' | 'intake' | 'draft' | 'settle' | 'connect'
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const tenantId = searchParams.get('tenantId')

    // Build query
    let query = adminSupabase
      .from('billing_usage_events')
      .select(`
        event_id,
        tenant_id,
        event_type,
        module,
        timestamp,
        metadata,
        core_tenants (
          firm_name,
          slug
        )
      `)
      .order('timestamp', { ascending: false })
      .limit(1000) // Limit for performance

    // Apply filters
    if (module && module !== 'all') {
      query = query.eq('module', module)
    }

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (startDate) {
      query = query.gte('timestamp', startDate)
    }

    if (endDate) {
      query = query.lte('timestamp', endDate)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching usage events:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Transform data to match frontend format
    const events = (data || []).map((event: any) => ({
      tenantId: event.tenant_id,
      tenantName: event.core_tenants?.firm_name || 'Unknown',
      eventType: event.event_type,
      module: event.module || 'intake',
      createdAt: event.timestamp,
      metadata: event.metadata || {},
    }))

    // Calculate aggregates
    const totalEvents = events.length
    const uniqueTenants = new Set(events.map((e: any) => e.tenantId)).size

    const eventsByType = events.reduce<Record<string, number>>((acc, event: any) => {
      acc[event.eventType] = (acc[event.eventType] || 0) + 1
      return acc
    }, {})

    return NextResponse.json({
      events,
      aggregates: {
        totalEvents,
        uniqueTenants,
        eventsByType,
      },
    })
  } catch (error: any) {
    logger.error('Error fetching analytics usage events:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

