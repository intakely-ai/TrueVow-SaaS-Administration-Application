import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/analytics/drafts
 * Get draft/document analytics metrics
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

    // Query draft metrics from usage_metrics
    let query = adminSupabase
      .from('usage_metrics')
      .select('*')
      .eq('metric_type', 'documents_generated')
      .gte('metric_date', start.toISOString().split('T')[0])
      .lte('metric_date', end.toISOString().split('T')[0])
      .order('metric_date', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data: draftData, error } = await query

    if (error) {
      logger.error('Error fetching draft analytics:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Aggregate by date
    const dailyMetrics: Record<string, any> = {}
    const templates: Record<string, number> = {}

    draftData?.forEach((item: any) => {
      const date = item.metric_date
      if (!dailyMetrics[date]) {
        dailyMetrics[date] = {
          date,
          totalDrafts: 0,
          completed: 0,
          inProgress: 0,
        }
      }
      dailyMetrics[date].totalDrafts += Number(item.metric_value) || 0
      // TODO: Add template tracking when available
    })

    const metricsArray = Object.values(dailyMetrics)

    // Calculate totals
    const totals = metricsArray.reduce(
      (acc, m) => ({
        totalDrafts: acc.totalDrafts + m.totalDrafts,
        completed: acc.completed + m.completed,
        inProgress: acc.inProgress + m.inProgress,
      }),
      { totalDrafts: 0, completed: 0, inProgress: 0 }
    )

    const summary = {
      totalDrafts: totals.totalDrafts,
      completed: totals.completed,
      inProgress: totals.inProgress,
      completionRate: totals.totalDrafts > 0 ? (totals.completed / totals.totalDrafts) * 100 : 0,
    }

    return createSuccessResponse({ metrics: metricsArray,
      templates: Object.entries(templates).map(([name, count]) => ({ name, count  })),
      summary,
      dateRange: {
        start: start.toISOString().split('T')[0],
        end: end.toISOString().split('T')[0],
      },
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/analytics/drafts:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

