import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/feature-flags/[flag_id]
 * Get a single feature flag
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { flag_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data: flag, error } = await adminSupabase
      .from('system_feature_flags')
      .select('*')
      .eq('flag_id', params.flag_id)
      .single()

    if (error || !flag) {
      throw ApiErrors.NOT_FOUND('Feature flag not found')
    }

    return createSuccessResponse({ flag  })
  } catch (error: any) {
    logger.error('Error fetching feature flag:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * PATCH /api/v1/feature-flags/[flag_id]
 * Update a feature flag
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { flag_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Get current flag for audit log
    const { data: currentFlag } = await adminSupabase
      .from('system_feature_flags')
      .select('*')
      .eq('flag_id', params.flag_id)
      .single()

    if (!currentFlag) {
      throw ApiErrors.NOT_FOUND('Feature flag not found')
    }

    const body = await request.json()
    const {
      flag_name,
      flag_description,
      is_enabled_globally,
      enabled_for_tiers,
      enabled_for_tenants,
      rollout_percentage,
      is_active,
    } = body

    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (flag_name !== undefined) updateData.flag_name = flag_name
    if (flag_description !== undefined) updateData.flag_description = flag_description
    if (is_enabled_globally !== undefined) updateData.is_enabled_globally = is_enabled_globally
    if (enabled_for_tiers !== undefined) updateData.enabled_for_tiers = enabled_for_tiers
    if (enabled_for_tenants !== undefined) updateData.enabled_for_tenants = enabled_for_tenants
    if (rollout_percentage !== undefined) updateData.rollout_percentage = rollout_percentage
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: flag, error } = await adminSupabase
      .from('system_feature_flags')
      .update(updateData)
      .eq('flag_id', params.flag_id)
      .select()
      .single()

    if (error) {
      logger.error('Error updating feature flag:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'feature_flag',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'feature_flag',
      target_id: params.flag_id,
      old_value: currentFlag,
      new_value: flag,
    } as any)

    return createSuccessResponse({ flag  })
  } catch (error: any) {
    logger.error('Error updating feature flag:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * DELETE /api/v1/feature-flags/[flag_id]
 * Delete (deactivate) a feature flag
 */
export const DELETE = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { flag_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { error } = await adminSupabase
      .from('system_feature_flags')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('flag_id', params.flag_id)

    if (error) {
      logger.error('Error deleting feature flag:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ success: true  })
  } catch (error: any) {
    logger.error('Error deleting feature flag:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

