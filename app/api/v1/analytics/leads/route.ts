import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/analytics/leads
 * Get lead analytics metrics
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

    // Query lead metrics from analytics_channel_usage
    let query = adminSupabase
      .from('analytics_channel_usage')
      .select('*')
      .gte('analytics_date', start.toISOString().split('T')[0])
      .lte('analytics_date', end.toISOString().split('T')[0])
      .order('analytics_date', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data: leadData, error } = await query

    if (error) {
      logger.error('Error fetching lead analytics:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Aggregate by source
    const sources: Record<string, any> = {}

    leadData?.forEach((item: any) => {
      const source = item.channel_name || 'Unknown'
      if (!sources[source]) {
        sources[source] = {
          source,
          totalLeads: 0,
          qualifiedLeads: 0,
          convertedLeads: 0,
          revenue: 0,
        }
      }
      sources[source].totalLeads += item.leads_total || 0
      sources[source].qualifiedLeads += item.leads_qualified || 0
      sources[source].convertedLeads += item.leads_converted || 0
      sources[source].revenue += item.revenue_generated || 0
    })

    // Calculate conversion rates
    const sourcesArray = Object.values(sources).map((source: any) => ({
      ...source,
      conversionRate: source.totalLeads > 0 ? (source.convertedLeads / source.totalLeads) * 100 : 0,
    }))

    // Calculate totals
    const totals = sourcesArray.reduce(
      (acc, s) => ({
        totalLeads: acc.totalLeads + s.totalLeads,
        qualifiedLeads: acc.qualifiedLeads + s.qualifiedLeads,
        convertedLeads: acc.convertedLeads + s.convertedLeads,
        revenue: acc.revenue + s.revenue,
      }),
      { totalLeads: 0, qualifiedLeads: 0, convertedLeads: 0, revenue: 0 }
    )

    const summary = {
      totalLeads: totals.totalLeads,
      qualifiedLeads: totals.qualifiedLeads,
      convertedLeads: totals.convertedLeads,
      totalRevenue: totals.revenue,
      qualificationRate: totals.totalLeads > 0 ? (totals.qualifiedLeads / totals.totalLeads) * 100 : 0,
      conversionRate: totals.totalLeads > 0 ? (totals.convertedLeads / totals.totalLeads) * 100 : 0,
    }

    return NextResponse.json({
      sources: sourcesArray,
      summary,
      dateRange: {
        start: start.toISOString().split('T')[0],
        end: end.toISOString().split('T')[0],
      },
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/analytics/leads:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

