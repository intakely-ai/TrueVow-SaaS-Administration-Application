import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tenants/{tenant_id}/phone-numbers
 * Get tenant phone number mappings
 * 
 * This endpoint is used by Tenant App to identify which tenant an incoming call belongs to
 * by matching the "To" phone number.
 * 
 * Authentication: Bearer {tenant_api_key} (to be implemented)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { tenant_id: string } }
) {
  try {
    const tenantId = params.tenant_id

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found')
    }

    // Fetch phone numbers for this tenant
    const { data: phoneNumbers, error: phoneError } = await adminSupabase
      .from('tenant_phone_numbers')
      .select('phone_number, is_primary, assigned_at')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('is_primary', { ascending: false })
      .order('assigned_at', { ascending: false })

    if (phoneError) {
      logger.error('Error fetching phone numbers:', phoneError)
      throw ApiErrors.INTERNAL_ERROR()
    }

    return createSuccessResponse({ tenant_id: tenantId,
      phone_numbers: (phoneNumbers || []).map((pn: any) => ({
        phone_number: pn.phone_number,
        is_primary: pn.is_primary || false,
        assigned_at: pn.assigned_at,
       })),
    })
  } catch (error: any) {
    logger.error('Error fetching tenant phone numbers:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

