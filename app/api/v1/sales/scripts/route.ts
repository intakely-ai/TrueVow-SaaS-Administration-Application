import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/sales/scripts
 * Get all sales scripts
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const scriptType = searchParams.get('script_type')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('sales_scripts')
      .select('*')
      .order('created_at', { ascending: false })

    if (scriptType) {
      query = query.eq('script_type', scriptType)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching scripts:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ scripts: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/scripts:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/sales/scripts
 * Create new sales script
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
      script_name,
      script_type,
      script_content,
      use_case,
      target_audience,
      success_metrics
    } = body

    if (!script_name || !script_type || !script_content) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: script_name, script_type, script_content')
    }

    const { data, error } = await adminSupabase
      .from('sales_scripts')
      .insert({
        script_name,
        script_type,
        script_content,
        use_case,
        target_audience: target_audience || {},
        success_metrics: success_metrics || {},
        is_active: true,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating script:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ script: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/scripts:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

