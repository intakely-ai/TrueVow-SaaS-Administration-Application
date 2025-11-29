import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/admin/tenant-instances
 * Get all tenant app instances with provisioning status
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')

    let query = adminSupabase
      .from('core_tenants')
      .select(`
        tenant_id,
        firm_name,
        firm_slug,
        account_status,
        tenant_database_url,
        tenant_database_region,
        tenant_database_size_gb,
        tenant_database_connection_limit,
        onboarding_completed,
        onboarding_step,
        activated_at,
        created_at
      `)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('account_status', status)
    }

    const { data: tenants, error } = await query

    if (error) {
      logger.error('Error fetching tenant instances:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Get health status from system_health_checks for each tenant
    const instances = await Promise.all(
      (tenants || []).map(async (tenant: any) => {
        // Get latest health check for this tenant's database
        const { data: healthCheck } = await adminSupabase
          .from('system_health_checks')
          .select('status, checked_at')
          .eq('check_name', `tenant_${tenant.tenant_id}_database`)
          .order('checked_at', { ascending: false })
          .limit(1)
          .single()

        return {
          ...tenant,
          health_status: healthCheck?.status || null,
          last_health_check: healthCheck?.checked_at || null,
        }
      })
    )

    return createSuccessResponse({ instances  })
  } catch (error: any) {
    logger.error('Error fetching tenant instances:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)
