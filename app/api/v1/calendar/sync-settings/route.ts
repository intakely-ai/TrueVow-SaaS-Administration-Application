import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/calendar/sync-settings
 * Get calendar sync settings for a tenant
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

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('tenant_id is required')
    }

    const { data: settings, error } = await adminSupabase
      .from('tenant_calendar_sync_settings')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = no rows returned, which is OK for settings
      logger.error('Error fetching calendar sync settings:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ settings: settings || null  })
  } catch (error: any) {
    logger.error('Error fetching calendar sync settings:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * PATCH /api/v1/calendar/sync-settings
 * Update calendar sync settings
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const { tenant_id, sync_frequency, sync_direction, conflict_resolution, auto_sync_enabled } = body

    if (!tenant_id) {
      throw ApiErrors.BAD_REQUEST('tenant_id is required')
    }

    const { data: settings, error } = await adminSupabase
      .from('tenant_calendar_sync_settings')
      .upsert({
        tenant_id,
        sync_frequency: sync_frequency || 'realtime',
        sync_direction: sync_direction || 'bidirectional',
        conflict_resolution: conflict_resolution || 'tenant_wins',
        auto_sync_enabled: auto_sync_enabled !== undefined ? auto_sync_enabled : true,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      logger.error('Error updating calendar sync settings:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ settings  })
  } catch (error: any) {
    logger.error('Error updating calendar sync settings:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

