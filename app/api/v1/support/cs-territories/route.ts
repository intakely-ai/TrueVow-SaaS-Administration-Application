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
 * GET /api/v1/support/cs-territories
 * Get customer success territory assignments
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
    const csManagerId = searchParams.get('cs_manager_id')

    let query = adminSupabase
      .from('support_cs_territory_assignments')
      .select(`
        *,
        cs_manager:cs_manager_id (
          admin_id,
          first_name,
          last_name,
          email
        ),
        solutions_engineer:solutions_engineer_id (
          admin_id,
          first_name,
          last_name,
          email
        ),
        cs_rep:cs_rep_id (
          admin_id,
          first_name,
          last_name,
          email
        ),
        tenant:tenant_id (
          tenant_id,
          firm_name
        )
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (csManagerId) {
      query = query.eq('cs_manager_id', csManagerId)
    }

    const { data: assignments, error } = await query

    if (error) {
      logger.error('Error fetching CS territories:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ assignments: assignments || []  })
  } catch (error: any) {
    logger.error('Error fetching CS territories:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/support/cs-territories
 * Create a CS territory assignment
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to manage territories')
    }

    const body = await request.json()
    const {
      tenant_id,
      cs_manager_id,
      solutions_engineer_id,
      cs_rep_id,
      territory_name,
      territory_description,
      region,
      auto_assign_tickets,
    } = body

    if (!tenant_id || !cs_manager_id) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, cs_manager_id')
    }

    const { data: assignment, error } = await adminSupabase
      .from('support_cs_territory_assignments')
      .insert({
        tenant_id,
        cs_manager_id,
        solutions_engineer_id: solutions_engineer_id || null,
        cs_rep_id: cs_rep_id || null,
        territory_name: territory_name || null,
        territory_description: territory_description || null,
        region: region || null,
        auto_assign_tickets: auto_assign_tickets !== false,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating CS territory:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ assignment  }, 201)
  } catch (error: any) {
    logger.error('Error creating CS territory:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

