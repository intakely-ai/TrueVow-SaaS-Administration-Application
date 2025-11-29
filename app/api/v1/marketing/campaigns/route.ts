import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/marketing/campaigns
 * Get marketing campaigns
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const campaignType = searchParams.get('campaign_type')
    const status = searchParams.get('status')

    let query = adminSupabase
      .from('marketing_campaigns')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (campaignType) {
      query = query.eq('campaign_type', campaignType)
    }
    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching campaigns:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ campaigns: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/marketing/campaigns:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/marketing/campaigns
 * Create marketing campaign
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
      campaign_type,
      channel,
      target_audience,
      target_channels,
      start_date,
      end_date,
      goal_type,
      goal_value,
      budget_amount,
      campaign_config
    } = body

    if (!campaign_name || !channel) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: campaign_name, channel')
    }

    const { data, error } = await adminSupabase
      .from('marketing_campaigns')
      .insert({
        campaign_name,
        campaign_type: campaign_type || 'outbound',
        channel,
        target_audience: target_audience || {},
        target_channels: target_channels || [],
        start_date,
        end_date,
        goal_type,
        goal_value,
        budget_amount,
        campaign_config: campaign_config || {},
        status: 'draft',
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating campaign:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ campaign: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/marketing/campaigns:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

