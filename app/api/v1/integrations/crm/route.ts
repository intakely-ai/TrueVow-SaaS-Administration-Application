import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/integrations/crm
 * List CRM integrations for a tenant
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
      throw ApiErrors.BAD_REQUEST('Missing required parameter: tenant_id')
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasViewPermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to view integrations')
    }

    const { data: integrations, error } = await adminSupabase
      .from('integration_tenant_connections')
      .select(`
        *,
        integration_catalog (
          integration_name,
          integration_code,
          provider_type,
          api_config
        )
      `)
      .eq('tenant_id', tenantId)
      .eq('integration_type', 'crm')
      .is('deleted_at', null)

    if (error) {
      logger.error('Error fetching CRM integrations:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ integrations: integrations || []  })
  } catch (error: any) {
    logger.error('Error fetching CRM integrations:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/integrations/crm
 * Create/configure CRM integration for a tenant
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
      return ApiErrors.FORBIDDEN('Forbidden: No permission to manage integrations')
    }

    const body = await request.json()
    const { tenant_id, provider_type, api_key, api_secret, configuration } = body

    if (!tenant_id || !provider_type) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, provider_type')
    }

    // Get integration catalog entry
    const { data: catalogEntry } = await adminSupabase
      .from('integration_catalog')
      .select('integration_id')
      .eq('integration_code', provider_type)
      .eq('is_active', true)
      .single()

    if (!catalogEntry) {
      return NextResponse.json({ error: `Invalid provider type: ${provider_type}` }, { status: 400 })
    }

    // Check if integration already exists
    const { data: existing } = await adminSupabase
      .from('integration_tenant_connections')
      .select('integration_id')
      .eq('tenant_id', tenant_id)
      .eq('integration_type', 'crm')
      .eq('integration_id', catalogEntry.integration_id)
      .is('deleted_at', null)
      .single()

    let integration

    if (existing) {
      // Update existing
      const { data, error } = await adminSupabase
        .from('integration_tenant_connections')
        .update({
          api_key_encrypted: api_key, // TODO: Encrypt before storing
          api_secret_encrypted: api_secret, // TODO: Encrypt before storing
          configuration: configuration || {},
          is_enabled: true,
          updated_at: new Date().toISOString(),
        })
        .eq('integration_id', existing.integration_id)
        .select()
        .single()

      if (error) {
        throw error
      }
      integration = data
    } else {
      // Create new
      const { data, error } = await adminSupabase
        .from('integration_tenant_connections')
        .insert({
          tenant_id,
          integration_id: catalogEntry.integration_id,
          integration_type: 'crm',
          api_key_encrypted: api_key, // TODO: Encrypt before storing
          api_secret_encrypted: api_secret, // TODO: Encrypt before storing
          configuration: configuration || {},
          is_enabled: true,
        })
        .select()
        .single()

      if (error) {
        throw error
      }
      integration = data
    }

    return NextResponse.json({ integration }, { status: existing ? 200 : 201 })
  } catch (error: any) {
    logger.error('Error managing CRM integration:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

