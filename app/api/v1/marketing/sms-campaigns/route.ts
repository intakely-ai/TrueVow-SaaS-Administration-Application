import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/marketing/sms-campaigns
 * Get all SMS campaigns
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')

    let query = adminSupabase
      .from('marketing_sms_campaigns')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    const { data: campaigns, error } = await query

    if (error) {
      logger.error('Error fetching SMS campaigns:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ campaigns: campaigns || []  })
  } catch (error: any) {
    logger.error('Error fetching SMS campaigns:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/marketing/sms-campaigns
 * Create a new SMS campaign
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      campaign_name,
      message,
      recipient_list_id,
      scheduled_at,
      status = 'draft',
    } = body

    if (!campaign_name || !message) {
      throw ApiErrors.BAD_REQUEST('campaign_name and message are required')
    }

    const { data: campaign, error } = await adminSupabase
      .from('marketing_sms_campaigns')
      .insert({
        campaign_name,
        message,
        recipient_list_id: recipient_list_id || null,
        scheduled_at: scheduled_at || null,
        status,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating SMS campaign:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ campaign  }, 201)
  } catch (error: any) {
    logger.error('Error creating SMS campaign:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

