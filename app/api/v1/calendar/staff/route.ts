import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/calendar/staff
 * Get staff members with calendar assignments for a tenant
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

    // Get staff/users for tenant
    const { data: staff, error } = await adminSupabase
      .from('core_users')
      .select(`
        user_id,
        first_name,
        last_name,
        email,
        role,
        tenant_calendar_assignments (
          assignment_id,
          is_primary,
          sync_enabled,
          tenant_calendar_connections (
            connection_id,
            calendar_name,
            provider,
            sync_status
          )
        )
      `)
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('first_name', { ascending: true })

    if (error) {
      logger.error('Error fetching staff:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Transform to frontend format
    const transformed = (staff || []).map((s: any) => ({
      id: s.user_id,
      name: `${s.first_name} ${s.last_name}`,
      role: s.role,
      email: s.email,
      color: `#${Math.floor(Math.random() * 16777215).toString(16)}`, // Random color for calendar
      calendars: (s.tenant_calendar_assignments || []).map((a: any) => ({
        assignment_id: a.assignment_id,
        is_primary: a.is_primary,
        sync_enabled: a.sync_enabled,
        calendar_name: a.tenant_calendar_connections?.calendar_name,
        provider: a.tenant_calendar_connections?.provider,
        sync_status: a.tenant_calendar_connections?.sync_status,
      })),
    }))

    return createSuccessResponse({ staff: transformed  })
  } catch (error: any) {
    logger.error('Error fetching staff:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)


