import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/calendar/assignments
 * Get attorney calendar assignments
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

    const { data: assignments, error } = await adminSupabase
      .from('tenant_calendar_assignments')
      .select(`
        *,
        core_users (
          user_id,
          first_name,
          last_name,
          email
        ),
        tenant_calendar_connections (
          calendar_id,
          calendar_name,
          provider
        )
      `)
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      logger.error('Error fetching calendar assignments:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ assignments: assignments || [], count: assignments?.length || 0  })
  } catch (error: any) {
    logger.error('Error fetching calendar assignments:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/calendar/assignments
 * Create a new calendar assignment
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const { tenant_id, user_id, calendar_connection_id, is_primary } = body

    if (!tenant_id || !user_id || !calendar_connection_id) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, user_id, calendar_connection_id')
    }

    const { data: assignment, error } = await adminSupabase
      .from('tenant_calendar_assignments')
      .insert({
        tenant_id,
        user_id,
        calendar_connection_id,
        is_primary: is_primary || false,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating calendar assignment:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ assignment  }, 201)
  } catch (error: any) {
    logger.error('Error creating calendar assignment:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

