import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/timesheet/summary
 * Get timesheet summary/aggregates
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const userId = searchParams.get('user_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('Missing tenant_id')
    }

    let query = adminSupabase
      .from('system_timesheet_entries')
      .select('duration_minutes, is_billable, billing_rate')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)

    if (userId) {
      query = query.eq('user_id', userId)
    }

    if (startDate) {
      query = query.gte('start_time', startDate)
    }

    if (endDate) {
      query = query.lte('end_time', endDate)
    }

    const { data: entries, error } = await query

    if (error) {
      logger.error('Error fetching timesheet summary:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Calculate aggregates
    const totalMinutes = (entries || []).reduce((sum, e) => sum + (e.duration_minutes || 0), 0)
    const billableMinutes = (entries || []).filter(e => e.is_billable).reduce((sum, e) => sum + (e.duration_minutes || 0), 0)
    const nonBillableMinutes = totalMinutes - billableMinutes

    const totalBilling = (entries || [])
      .filter(e => e.is_billable && e.billing_rate)
      .reduce((sum, e) => sum + ((e.duration_minutes || 0) / 60) * (e.billing_rate || 0), 0)

    return NextResponse.json({
      summary: {
        total_entries: entries?.length || 0,
        total_minutes: totalMinutes,
        total_hours: Math.round((totalMinutes / 60) * 100) / 100,
        billable_minutes: billableMinutes,
        billable_hours: Math.round((billableMinutes / 60) * 100) / 100,
        non_billable_minutes: nonBillableMinutes,
        non_billable_hours: Math.round((nonBillableMinutes / 60) * 100) / 100,
        total_billing: Math.round(totalBilling * 100) / 100,
      },
    })
  } catch (error: any) {
    logger.error('Error fetching timesheet summary:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

