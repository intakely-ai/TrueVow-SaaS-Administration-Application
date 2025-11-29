import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/marketing/gtm-strategies
 * Get GTM strategies
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const strategyType = searchParams.get('strategy_type')
    const status = searchParams.get('strategy_status')

    let query = adminSupabase
      .from('marketing_gtm_strategies')
      .select('*')
      .order('created_at', { ascending: false })

    if (strategyType) {
      query = query.eq('strategy_type', strategyType)
    }
    if (status) {
      query = query.eq('strategy_status', status)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching GTM strategies:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ strategies: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/marketing/gtm-strategies:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/marketing/gtm-strategies
 * Create GTM strategy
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
      strategy_name,
      strategy_type,
      execution_plan,
      target_metrics,
      start_date,
      end_date,
      milestones
    } = body

    if (!strategy_name || !strategy_type) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: strategy_name, strategy_type')
    }

    const totalMilestones = milestones?.length || 0

    const { data, error } = await adminSupabase
      .from('marketing_gtm_strategies')
      .insert({
        strategy_name,
        strategy_type,
        execution_plan: execution_plan || {},
        target_metrics: target_metrics || {},
        start_date,
        end_date,
        milestones: milestones || [],
        strategy_status: 'draft',
        total_milestones: totalMilestones,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating GTM strategy:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ strategy: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/marketing/gtm-strategies:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

