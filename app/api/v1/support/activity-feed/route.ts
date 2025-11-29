import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/support/activity-feed
 * Get team activity feed
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_REPORTS)
    if (!hasViewPermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to view activity feed')
    }

    const { searchParams } = new URL(request.url)
    const ticketId = searchParams.get('ticket_id')
    const userId = searchParams.get('user_id')
    const activityType = searchParams.get('activity_type')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = adminSupabase
      .from('support_team_activity_feed')
      .select(`
        *,
        core_users (
          user_id,
          full_name,
          email
        ),
        support_tickets (
          ticket_id,
          ticket_number,
          subject
        )
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (ticketId) {
      query = query.eq('ticket_id', ticketId)
    }

    if (userId) {
      query = query.eq('user_id', userId)
    }

    if (activityType) {
      query = query.eq('activity_type', activityType)
    }

    const { data: activities, error } = await query

    if (error) {
      logger.error('Error fetching activity feed:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Format activities
    const formattedActivities = (activities || []).map((activity: any) => ({
      activityId: activity.activity_id,
      activityType: activity.activity_type,
      activityDescription: activity.activity_description,
      ticketId: activity.ticket_id,
      ticketNumber: activity.support_tickets?.ticket_number,
      ticketSubject: activity.support_tickets?.subject,
      userId: activity.user_id,
      userName: activity.core_users?.full_name || activity.core_users?.email,
      userEmail: activity.core_users?.email,
      relatedEntityType: activity.related_entity_type,
      relatedEntityId: activity.related_entity_id,
      metadata: activity.metadata || {},
      createdAt: activity.created_at,
    }))

    return createPaginatedResponse(data, total, limit, offset)
  } catch (error: any) {
    logger.error('Error in activity feed:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

