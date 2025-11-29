import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/support/notifications
 * Get notifications for current user
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const unreadOnly = searchParams.get('unread_only') === 'true'
    const limit = parseInt(searchParams.get('limit') || '50')

    let query = adminSupabase
      .from('support_notifications')
      .select(`
        *,
        support_tickets (
          ticket_id,
          ticket_number,
          subject
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (unreadOnly) {
      query = query.eq('is_read', false)
    }

    const { data: notifications, error } = await query

    if (error) {
      logger.error('Error fetching notifications:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ notifications: notifications || []  })
  } catch (error: any) {
    logger.error('Error fetching notifications:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/support/notifications
 * Create a notification
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const { user_id, ticket_id, type, message, metadata } = body

    if (!user_id || !ticket_id || !type || !message) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: user_id, ticket_id, type, message')
    }

    const { data: notification, error } = await adminSupabase
      .from('support_notifications')
      .insert({
        user_id,
        ticket_id,
        type,
        message,
        metadata: metadata || {},
        is_read: false,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating notification:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // NOTE: Send email notification if user has email notifications enabled
    // NOTE: Send real-time notification (WebSocket)

    return createSuccessResponse({ notification  }, 201)
  } catch (error: any) {
    logger.error('Error creating notification:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * PATCH /api/v1/support/notifications/[id]/read
 * Mark notification as read
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const notificationId = searchParams.get('id')
    const markAllRead = searchParams.get('mark_all') === 'true'

    if (markAllRead) {
      // Mark all notifications as read for user
      await adminSupabase
        .from('support_notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('is_read', false)

      return createSuccessResponse({ success: true, message: 'All notifications marked as read'  })
    }

    if (!notificationId) {
      throw ApiErrors.BAD_REQUEST('Missing notification ID')
    }

    const { data: notification, error } = await adminSupabase
      .from('support_notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('notification_id', notificationId)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      logger.error('Error updating notification:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ notification  })
  } catch (error: any) {
    logger.error('Error updating notification:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

