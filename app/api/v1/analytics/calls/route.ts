import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/analytics/calls
 * Get call analytics metrics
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

    // Default to last 30 days
    const end = endDate ? new Date(endDate) : new Date()
    const start = startDate
      ? new Date(startDate)
      : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000)

    // Query call metrics from analytics_channel_usage or usage_metrics
    let query = adminSupabase
      .from('analytics_channel_usage')
      .select('*')
      .gte('analytics_date', start.toISOString().split('T')[0])
      .lte('analytics_date', end.toISOString().split('T')[0])
      .order('analytics_date', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data: callData, error } = await query

    if (error) {
      logger.error('Error fetching call analytics:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Transform to frontend format
    const metrics = (callData || []).map((item: any) => ({
      date: item.analytics_date,
      totalCalls: item.phone_total_calls || 0,
      successfulCalls: item.phone_answered_calls || 0,
      failedCalls: (item.phone_total_calls || 0) - (item.phone_answered_calls || 0),
      avgLatency: item.phone_avg_latency_ms || 0,
      avgDuration: item.phone_avg_duration_seconds || 0,
    }))

    // Calculate totals
    const totals = metrics.reduce(
      (acc, m) => ({
        totalCalls: acc.totalCalls + m.totalCalls,
        successfulCalls: acc.successfulCalls + m.successfulCalls,
        failedCalls: acc.failedCalls + m.failedCalls,
        totalLatency: acc.totalLatency + m.avgLatency,
        totalDuration: acc.totalDuration + m.avgDuration,
        count: acc.count + 1,
      }),
      { totalCalls: 0, successfulCalls: 0, failedCalls: 0, totalLatency: 0, totalDuration: 0, count: 0 }
    )

    const summary = {
      totalCalls: totals.totalCalls,
      successfulCalls: totals.successfulCalls,
      failedCalls: totals.failedCalls,
      successRate: totals.totalCalls > 0 ? (totals.successfulCalls / totals.totalCalls) * 100 : 0,
      avgLatency: totals.count > 0 ? totals.totalLatency / totals.count : 0,
      avgDuration: totals.count > 0 ? totals.totalDuration / totals.count : 0,
    }

    return NextResponse.json({
      metrics,
      summary,
      dateRange: {
        start: start.toISOString().split('T')[0],
        end: end.toISOString().split('T')[0],
      },
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/analytics/calls:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

