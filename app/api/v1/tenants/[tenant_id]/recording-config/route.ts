import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tenants/[tenant_id]/recording-config
 * Get recording configuration for a tenant
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_TENANTS)
    if (!hasViewPermission) {
      return ApiErrors.FORBIDDEN('Forbidden')
    }

    const { tenant_id } = params

    // Get recording config
    const { data: config, error } = await adminSupabase
      .from('tenant_recording_config')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No config exists, return default
        return createSuccessResponse({ tenant_id,
          recording_enabled: false,
          consent_provided: false,
          record_phone_calls: true,
          record_video_calls: true,
          record_email_threads: false,
          record_chat_conversations: true,
          retention_days: 7,
          grace_period_hours: 48,
         })
      }
      logger.error('Error fetching recording config:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return NextResponse.json(config)
  } catch (error: any) {
    logger.error('Error fetching recording config:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * PUT /api/v1/tenants/[tenant_id]/recording-config
 * Update recording configuration for a tenant
 */
export const PUT = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasEditPermission = await hasPermission(user.id, Permissions.EDIT_TENANTS)
    if (!hasEditPermission) {
      return ApiErrors.FORBIDDEN('Forbidden')
    }

    const { tenant_id } = params
    const body = await request.json()

    // Validate required fields if enabling recording
    if (body.recording_enabled && !body.consent_provided) {
      throw ApiErrors.BAD_REQUEST('Written consent is required before enabling recording')
    }

    if (body.recording_enabled && !body.consent_document_url) {
      throw ApiErrors.BAD_REQUEST('Consent document URL is required')
    }

    // Prepare update data
    const updateData: any = {
      tenant_id,
      recording_enabled: body.recording_enabled || false,
      consent_provided: body.consent_provided || false,
      consent_document_url: body.consent_document_url,
      consent_signed_date: body.consent_signed_date ? new Date(body.consent_signed_date) : null,
      consent_signed_by: body.consent_signed_by,
      consent_signed_email: body.consent_signed_email,
      record_phone_calls: body.record_phone_calls ?? true,
      record_video_calls: body.record_video_calls ?? true,
      record_email_threads: body.record_email_threads ?? false,
      record_chat_conversations: body.record_chat_conversations ?? true,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    // Check if config exists
    const { data: existing } = await adminSupabase
      .from('tenant_recording_config')
      .select('config_id')
      .eq('tenant_id', tenant_id)
      .single()

    let result
    if (existing) {
      // Update existing
      const { data, error } = await adminSupabase
        .from('tenant_recording_config')
        .update(updateData)
        .eq('tenant_id', tenant_id)
        .select()
        .single()

      if (error) {
        logger.error('Error updating recording config:', error)
        throw ApiErrors.DATABASE_ERROR('Database error', error)
      }
      result = data
    } else {
      // Create new
      updateData.created_by = user.id
      const { data, error } = await adminSupabase
        .from('tenant_recording_config')
        .insert(updateData)
        .select()
        .single()

      if (error) {
        logger.error('Error creating recording config:', error)
        throw ApiErrors.DATABASE_ERROR('Database error', error)
      }
      result = data
    }

    return NextResponse.json(result)
  } catch (error: any) {
    logger.error('Error updating recording config:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

