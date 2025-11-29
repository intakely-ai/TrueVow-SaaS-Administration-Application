import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/analytics/usage
 * Get aggregated usage metrics (calls, leads, drafts)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const tenantId = searchParams.get('tenant_id')

    // Default to last 30 days if not specified
    const end = endDate ? new Date(endDate) : new Date()
    const start = startDate
      ? new Date(startDate)
      : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000)

    // Build query for usage metrics
    let query = adminSupabase
      .from('usage_metrics')
      .select('*')
      .gte('metric_date', start.toISOString().split('T')[0])
      .lte('metric_date', end.toISOString().split('T')[0])
      .order('metric_date', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data: metrics, error } = await query

    if (error) {
      logger.error('Error fetching usage metrics:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Aggregate metrics by type
    const aggregated = {
      calls: {
        total: 0,
        successful: 0,
        failed: 0,
        avgLatency: 0,
        avgDuration: 0,
      },
      leads: {
        total: 0,
        qualified: 0,
        converted: 0,
        bySource: {} as Record<string, number>,
      },
      drafts: {
        total: 0,
        completed: 0,
        inProgress: 0,
        byTemplate: {} as Record<string, number>,
      },
    }

    // Process metrics
    const callMetrics: any[] = []
    const leadMetrics: any[] = []
    const draftMetrics: any[] = []

    metrics?.forEach((metric: any) => {
      if (metric.metric_type === 'calls_intake' || metric.metric_type === 'calls_outbound') {
        callMetrics.push(metric)
        aggregated.calls.total += Number(metric.metric_value) || 0
      } else if (metric.metric_type === 'leads_created' || metric.metric_type === 'leads_qualified') {
        leadMetrics.push(metric)
        aggregated.leads.total += Number(metric.metric_value) || 0
      } else if (metric.metric_type === 'documents_generated') {
        draftMetrics.push(metric)
        aggregated.drafts.total += Number(metric.metric_value) || 0
      }
    })

    // Calculate averages and rates
    if (callMetrics.length > 0) {
      const successfulCalls = callMetrics.filter((m) => m.metric_value > 0).length
      aggregated.calls.successful = successfulCalls
      aggregated.calls.failed = callMetrics.length - successfulCalls
    }

    return NextResponse.json({
      metrics: aggregated,
      dateRange: {
        start: start.toISOString().split('T')[0],
        end: end.toISOString().split('T')[0],
      },
      raw: metrics || [],
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/analytics/usage:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

