import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/feature-flags
 * Get all feature flags
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data: flags, error } = await adminSupabase
      .from('system_feature_flags')
      .select('*')
      .eq('is_active', true)
      .order('flag_name', { ascending: true })

    if (error) {
      logger.error('Error fetching feature flags:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ flags: flags || []  })
  } catch (error: any) {
    logger.error('Error fetching feature flags:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/feature-flags
 * Create a new feature flag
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
      flag_key,
      flag_name,
      flag_description,
      is_enabled_globally,
      enabled_for_tiers,
      enabled_for_tenants,
      rollout_percentage,
    } = body

    if (!flag_key || !flag_name) {
      throw ApiErrors.BAD_REQUEST('Missing flag_key or flag_name')
    }

    const { data: flag, error } = await adminSupabase
      .from('system_feature_flags')
      .insert({
        flag_key,
        flag_name,
        flag_description: flag_description || null,
        is_enabled_globally: is_enabled_globally || false,
        enabled_for_tiers: enabled_for_tiers || [],
        enabled_for_tenants: enabled_for_tenants || [],
        rollout_percentage: rollout_percentage || 0,
        is_active: true,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating feature flag:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'feature_flag',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'feature_flag',
      target_id: flag.flag_id,
      new_value: { flag_key, flag_name, is_enabled_globally },
    } as any)

    return createSuccessResponse({ flag  }, 201)
  } catch (error: any) {
    logger.error('Error creating feature flag:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

