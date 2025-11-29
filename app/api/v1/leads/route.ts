import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { callTenantAppAPI } from '@/lib/utils/tenantClient'
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createPaginatedResponse, createSuccessResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { logger } from '@/lib/api/logger'
import { z } from 'zod'

// Query parameter schema
const getLeadsQuerySchema = z.object({
  tenant_id: z.string().optional(),
  stage: z.string().optional(),
  source: z.string().optional(),
  owner: z.string().optional(),
  search: z.string().optional(),
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
})

/**
 * GET /api/v1/leads
 * Get all leads (with optional filters)
 * 
 * Fetches leads from Tenant App databases (per-tenant data)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    const { tenant_id, stage, source, owner, search, limit, offset } = await validateQuery(
      request,
      getLeadsQuerySchema
    )

    logger.info('Fetching leads', { tenant_id, stage, source, limit, offset })

    // If tenant_id provided, fetch from that tenant's app
    if (tenantId) {
      const result = await callTenantAppAPI(
        tenantId,
        `/api/v1/leads/tenant?tenant_id=${tenantId}&limit=${limit}&offset=${offset}${stage ? `&status=${stage}` : ''}${source ? `&practice_area=${source}` : ''}`,
        { method: 'GET' }
      )

      if (!result.success) {
        logger.error('Failed to fetch leads from tenant app', { tenant_id, error: result.error })
        throw ApiErrors.INTERNAL_ERROR(result.error || 'Failed to fetch leads')
      }

      return createPaginatedResponse(
        result.data?.leads || [],
        result.data?.total || 0,
        result.data?.limit || limit,
        result.data?.offset || offset
      )
    }

    // If no tenant_id, fetch from all tenants (aggregate)
    // Get all active tenants
    const { data: tenants, error: tenantsError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('status', 'active')
      .is('deleted_at', null)

    if (tenantsError) {
      logger.error('Error fetching tenants', tenantsError)
      throw ApiErrors.DATABASE_ERROR('Failed to fetch tenants', tenantsError)
    }

    // Fetch leads from each tenant app
    const allLeads: any[] = []
    const tenantPromises = (tenants || []).map(async (tenant) => {
      const result = await callTenantAppAPI(
        tenant.tenant_id,
        `/api/v1/leads/tenant?tenant_id=${tenant.tenant_id}&limit=${limit}&offset=${offset}${stage ? `&status=${stage}` : ''}`,
        { method: 'GET' }
      )

      if (result.success && result.data?.leads) {
        allLeads.push(...result.data.leads)
      }
    })

    await Promise.all(tenantPromises)

    // Apply client-side filters (search, owner) if needed
    let filteredLeads = allLeads
    if (search) {
      const searchLower = search.toLowerCase()
      filteredLeads = filteredLeads.filter(lead =>
        (lead.first_name?.toLowerCase().includes(searchLower)) ||
        (lead.last_name?.toLowerCase().includes(searchLower)) ||
        (lead.email?.toLowerCase().includes(searchLower)) ||
        (lead.phone?.includes(search))
      )
    }

    // Sort by created_at descending
    filteredLeads.sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime()
      const dateB = new Date(b.created_at || 0).getTime()
      return dateB - dateA
    })

    return createPaginatedResponse(
      filteredLeads.slice(offset, offset + limit),
      filteredLeads.length,
      limit,
      offset
    )
  })
)

// Request body schema for POST
const createLeadBodySchema = z.object({
  firm: z.string().min(1),
  contactName: z.string().min(1),
  email: CommonSchemas.email.optional(),
  phone: CommonSchemas.phone.optional(),
  source: z.string().default('website'),
  stage: z.string().default('new'),
  value: z.string().optional(),
  owner: z.string().optional(),
  notes: z.string().optional(),
})

/**
 * POST /api/v1/leads
 * Create a new lead
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    const body = await validateBody(request, createLeadBodySchema)

    logger.info('Creating lead', { firm: body.firm, contactName: body.contactName })

    const leadData = {
      firm_name: body.firm,
      contact_name: body.contactName,
      email: body.email || null,
      phone: body.phone || null,
      source: body.source,
      pipeline_stage: body.stage,
      estimated_arr: body.value ? parseFloat(body.value.replace(/[^0-9.]/g, '')) : null,
      owner_id: body.owner || null,
      notes: body.notes || null,
    }

    const { data, error } = await adminSupabase
      .from('sales_leads')
      .insert([leadData])
      .select()
      .single()

    if (error) {
      logger.error('Error creating lead', error)
      throw ApiErrors.DATABASE_ERROR('Failed to create lead', error)
    }

    logger.info('Lead created successfully', { lead_id: data.lead_id })

    return createSuccessResponse({ lead: data }, 201)
  })
)

// Request body schema for PATCH
const updateLeadBodySchema = z.object({
  firm_name: z.string().optional(),
  contact_name: z.string().optional(),
  email: CommonSchemas.email.optional(),
  phone: CommonSchemas.phone.optional(),
  source: z.string().optional(),
  pipeline_stage: z.string().optional(),
  estimated_arr: z.number().optional(),
  owner_id: z.string().optional(),
  notes: z.string().optional(),
})

// Path parameters schema
const leadParamsSchema = z.object({
  id: z.string().uuid(),
})

/**
 * PATCH /api/v1/leads/[id]
 * Update a lead (especially stage)
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context: { params: { id: string } }) => {
    const { id: leadId } = validateParams(context.params, leadParamsSchema)
    const body = await validateBody(request, updateLeadBodySchema)

    logger.info('Updating lead', { lead_id: leadId })

    const { data, error } = await adminSupabase
      .from('sales_leads')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
      })
      .eq('lead_id', leadId)
      .select()
      .single()

    if (error) {
      logger.error('Error updating lead', error)
      throw ApiErrors.DATABASE_ERROR('Failed to update lead', error)
    }

    if (!data) {
      throw ApiErrors.NOT_FOUND('Lead')
    }

    logger.info('Lead updated successfully', { lead_id: leadId })

    return createSuccessResponse({ lead: data })
  })
)

