/**
 * EXAMPLE: Refactored tenants route using new error handling and validation
 * 
 * This shows how to use the new middleware and validation utilities
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors';
import { validateQuery, CommonSchemas } from '@/lib/api/validation';
import { adminSupabase } from '@/lib/supabaseClient';
import { logger } from '@/lib/api/logger';

// Query parameter schema
const getTenantsQuerySchema = z.object({
  status: CommonSchemas.accountStatus.optional(),
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});

// Request body schema for POST
const createTenantBodySchema = z.object({
  tenant_id: z.string().min(1),
  company_name: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  account_status: CommonSchemas.accountStatus.default('trial'),
  contact_email: CommonSchemas.email,
  contact_phone: CommonSchemas.phone.optional(),
});

/**
 * GET /api/v1/tenants
 * Get all tenants with pagination and filtering
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    // Validate query parameters
    const { status, limit, offset } = await validateQuery(
      request,
      getTenantsQuerySchema
    );

    logger.info('Fetching tenants', { status, limit, offset });

    // Fetch tenants
    let tenantQuery = adminSupabase
      .from('core_tenants')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      tenantQuery = tenantQuery.eq('account_status', status);
    }

    const { data: tenants, error: tenantsError, count } = await tenantQuery;

    if (tenantsError) {
      logger.error('Error fetching tenants', tenantsError);
      throw ApiErrors.DATABASE_ERROR('Failed to fetch tenants', tenantsError);
    }

    if (!tenants || tenants.length === 0) {
      return createPaginatedResponse([], 0, limit, offset);
    }

    // Fetch subscriptions for all tenants
    const tenantIds = tenants.map((t: any) => t.tenant_id);
    const { data: subscriptions } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        pricing_tier:pricing_tiers(*)
      `)
      .in('tenant_id', tenantIds)
      .eq('status', 'active')
      .is('deleted_at', null);

    // Combine data
    const tenantsWithSubscriptions = tenants.map((tenant: any) => {
      const subscription = subscriptions?.find(
        (s: any) => s.tenant_id === tenant.tenant_id
      );
      return {
        ...tenant,
        subscription,
      };
    });

    // Get total count
    let countQuery = adminSupabase
      .from('core_tenants')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null);

    if (status) {
      countQuery = countQuery.eq('account_status', status);
    }

    const { count: totalCount } = await countQuery;

    return createPaginatedResponse(
      tenantsWithSubscriptions,
      totalCount || 0,
      limit,
      offset
    );
  })
);

/**
 * POST /api/v1/tenants
 * Create a new tenant
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    // Validate request body
    const body = await validateQuery(request, createTenantBodySchema);

    logger.info('Creating tenant', { tenant_id: body.tenant_id });

    // Check if tenant already exists
    const { data: existing } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', body.tenant_id)
      .is('deleted_at', null)
      .single();

    if (existing) {
      throw ApiErrors.CONFLICT('Tenant already exists');
    }

    // Check if slug is taken
    const { data: slugExists } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('slug', body.slug)
      .is('deleted_at', null)
      .single();

    if (slugExists) {
      throw ApiErrors.CONFLICT('Slug already exists');
    }

    // Create tenant
    const { data: tenant, error: createError } = await adminSupabase
      .from('core_tenants')
      .insert({
        tenant_id: body.tenant_id,
        company_name: body.company_name,
        slug: body.slug,
        account_status: body.account_status,
        contact_email: body.contact_email,
        contact_phone: body.contact_phone,
      })
      .select()
      .single();

    if (createError) {
      logger.error('Error creating tenant', createError);
      throw ApiErrors.DATABASE_ERROR('Failed to create tenant', createError);
    }

    logger.info('Tenant created successfully', { tenant_id: tenant.tenant_id });

    return createSuccessResponse(tenant, 201);
  })
);

