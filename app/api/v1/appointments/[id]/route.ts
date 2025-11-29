import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/appointments/[id]
 * Get a single appointment
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { data: appointment, error } = await adminSupabase
      .from('tenant_appointments')
      .select(`
        *,
        core_contacts (
          contact_id,
          first_name,
          last_name,
          email
        ),
        core_users (
          user_id,
          first_name,
          last_name,
          email
        )
      `)
      .eq('appointment_id', params.id)
      .is('deleted_at', null)
      .single()

    if (error || !appointment) {
      throw ApiErrors.NOT_FOUND('Appointment not found')
    }

    return createSuccessResponse({ appointment  })
  } catch (error: any) {
    logger.error('Error fetching appointment:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * PUT /api/v1/appointments/[id]
 * Update an appointment
 */
export const PUT = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      title,
      description,
      event_type,
      start_time,
      end_time,
      timezone,
      all_day,
      client_id,
      client_name,
      client_email,
      attorney_id,
      attorney_name,
      location,
      location_type,
      meeting_url,
      notes,
      status,
      reminder_minutes,
    } = body

    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (title !== undefined) updateData.title = title
    if (description !== undefined) updateData.description = description
    if (event_type !== undefined) updateData.event_type = event_type
    if (start_time !== undefined) updateData.start_time = start_time
    if (end_time !== undefined) updateData.end_time = end_time
    if (timezone !== undefined) updateData.timezone = timezone
    if (all_day !== undefined) updateData.all_day = all_day
    if (client_id !== undefined) updateData.client_id = client_id
    if (client_name !== undefined) updateData.client_name = client_name
    if (client_email !== undefined) updateData.client_email = client_email
    if (attorney_id !== undefined) updateData.attorney_id = attorney_id
    if (attorney_name !== undefined) updateData.attorney_name = attorney_name
    if (location !== undefined) updateData.location = location
    if (location_type !== undefined) updateData.location_type = location_type
    if (meeting_url !== undefined) updateData.meeting_url = meeting_url
    if (notes !== undefined) updateData.notes = notes
    if (status !== undefined) updateData.status = status
    if (reminder_minutes !== undefined) updateData.reminder_minutes = reminder_minutes

    const { data: appointment, error } = await adminSupabase
      .from('tenant_appointments')
      .update(updateData)
      .eq('appointment_id', params.id)
      .select()
      .single()

    if (error) {
      logger.error('Error updating appointment:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // TODO: Sync to external calendar if connection exists

    return createSuccessResponse({ appointment  })
  } catch (error: any) {
    logger.error('Error updating appointment:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * DELETE /api/v1/appointments/[id]
 * Delete (soft delete) an appointment
 */
export const DELETE = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { error } = await adminSupabase
      .from('tenant_appointments')
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('appointment_id', params.id)

    if (error) {
      logger.error('Error deleting appointment:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // TODO: Delete from external calendar if synced

    return createSuccessResponse({ success: true  })
  } catch (error: any) {
    logger.error('Error deleting appointment:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}


