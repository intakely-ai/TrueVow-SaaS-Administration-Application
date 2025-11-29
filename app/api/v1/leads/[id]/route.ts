import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * PATCH /api/v1/leads/[id]
 * Update a lead (especially stage)
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { id: string } }
) {
  try {
    const body = await request.json()
    const leadId = params.id

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Map frontend field names to database field names
    if (body.stage !== undefined) {
      updateData.pipeline_stage = body.stage
    }
    if (body.firm !== undefined) {
      updateData.firm_name = body.firm
    }
    if (body.contactName !== undefined) {
      updateData.contact_name = body.contactName
    }
    if (body.email !== undefined) {
      updateData.email = body.email
    }
    if (body.phone !== undefined) {
      updateData.phone = body.phone
    }
    if (body.source !== undefined) {
      updateData.source = body.source
    }
    if (body.value !== undefined) {
      updateData.estimated_arr = body.value ? parseFloat(body.value.replace(/[^0-9.]/g, '')) : null
    }
    if (body.owner !== undefined) {
      updateData.owner_id = body.owner
    }
    if (body.notes !== undefined) {
      updateData.notes = body.notes
    }

    const { data, error } = await adminSupabase
      .from('sales_leads')
      .update(updateData)
      .eq('lead_id', leadId)
      .select()
      .single()

    if (error) {
      logger.error('Error updating lead:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    if (!data) {
      throw ApiErrors.NOT_FOUND('Lead not found')
    }

    return createSuccessResponse({ lead: data  })
  } catch (error: any) {
    logger.error('Unexpected error in PATCH /api/v1/leads/[id]:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
}

/**
 * GET /api/v1/leads/[id]
 * Get a single lead by ID (with full transcript and answers)
 * 
 * Fetches from Tenant App database
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { id: string } }
) {
  try {
    const leadId = params.id
    const searchParams = request.nextUrl.searchParams
    const tenantId = searchParams.get('tenant_id')

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('tenant_id query parameter is required')
    }

    // Fetch from Tenant App
    const result = await callTenantAppAPI(
      tenantId,
      `/api/v1/leads/tenant/${leadId}?tenant_id=${tenantId}`,
      { method: 'GET' }
    )

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch lead' },
        { status: result.error?.includes('404') ? 404 : 500 }
      )
    }

    return createSuccessResponse({ lead: result.data?.lead  })
  } catch (error: any) {
    logger.error('Unexpected error in GET /api/v1/leads/[id]:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
}

