import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/calendar/connections
 * Get calendar connections for a tenant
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

    const { data: connections, error } = await adminSupabase
      .from('tenant_calendar_connections')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      logger.error('Error fetching calendar connections:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ connections: connections || [], count: connections?.length || 0  })
  } catch (error: any) {
    logger.error('Error fetching calendar connections:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/calendar/connections
 * Create a new calendar connection
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const { tenant_id, provider, calendar_id, calendar_name, sync_enabled, credentials } = body

    if (!tenant_id || !provider || !calendar_id) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, provider, calendar_id')
    }

    const { data: connection, error } = await adminSupabase
      .from('tenant_calendar_connections')
      .insert({
        tenant_id,
        provider,
        calendar_id,
        calendar_name: calendar_name || null,
        sync_enabled: sync_enabled || false,
        credentials: credentials || {},
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating calendar connection:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ connection  }, 201)
  } catch (error: any) {
    logger.error('Error creating calendar connection:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

