import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createPaginatedResponse, createSuccessResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation'
import { logger } from '@/lib/api/logger'
import { z } from 'zod'

// Query parameter schema
const getTenantsQuerySchema = z.object({
  status: CommonSchemas.accountStatus.optional(),
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
})

/**
 * GET /api/v1/tenants
 * Get all tenants with full overview data (subscriptions, usage, etc.)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    const { status, limit, offset } = await validateQuery(request, getTenantsQuerySchema)

    logger.info('Fetching tenants', { status, limit, offset })

    // Fetch tenants
    let tenantQuery = adminSupabase
      .from('core_tenants')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status) {
      tenantQuery = tenantQuery.eq('account_status', status)
    }

    const { data: tenants, error: tenantsError } = await tenantQuery

    if (tenantsError) {
      logger.error('Error fetching tenants', tenantsError)
      throw ApiErrors.DATABASE_ERROR('Failed to fetch tenants', tenantsError)
    }

    if (!tenants || tenants.length === 0) {
      return createPaginatedResponse([], 0, limit, offset)
    }

    // Fetch subscriptions for all tenants
    const tenantIds = tenants.map((t: any) => t.tenant_id)
    const { data: subscriptions } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        pricing_tier:pricing_tiers(*)
      `)
      .in('tenant_id', tenantIds)
      .eq('status', 'active')
      .order('created_at', { ascending: false })

    // Fetch usage metrics for current month
    const currentMonthStart = new Date()
    currentMonthStart.setDate(1)
    currentMonthStart.setHours(0, 0, 0, 0)

    const { data: usageMetrics } = await adminSupabase
      .from('usage_metrics')
      .select('*')
      .in('tenant_id', tenantIds)
      .gte('metric_date', currentMonthStart.toISOString().split('T')[0])

    // Build response with enriched data
    const enrichedTenants = tenants.map((tenant: any) => {
      const subscription = subscriptions?.find((s: any) => s.tenant_id === tenant.tenant_id)
      const metrics = usageMetrics?.filter((m: any) => m.tenant_id === tenant.tenant_id) || []
      
      const currentMonthCalls = metrics.reduce((sum: number, m: any) => sum + (m.calls_handled || 0), 0)
      const currentMonthBookings = metrics.reduce((sum: number, m: any) => sum + (m.bookings_created || 0), 0)

      return {
        tenantId: tenant.tenant_id,
        firmName: tenant.firm_name,
        firmSlug: tenant.firm_slug || tenant.slug,
        primaryContactEmail: tenant.primary_contact_email,
        accountStatus: tenant.account_status || 'trial',
        region: tenant.region || 'US · CA',
        practiceAreas: tenant.practice_areas || [],
        createdAt: tenant.created_at,
        onboardingStep: tenant.onboarding_step || 0,
        onboardingTotalSteps: tenant.onboarding_total_steps || 6,
        onboardingElapsedMinutes: tenant.onboarding_elapsed_minutes || 0,
        planName: subscription?.pricing_tier?.tier_name || 'Free Trial',
        planSlug: subscription?.pricing_tier?.tier_code || 'free_trial',
        billingStatus: subscription?.status || 'trialing',
        actualPriceMonthly: subscription?.price_per_booking 
          ? (subscription.price_per_booking * currentMonthBookings)
          : (subscription?.pricing_tier?.monthly_price || 0),
        currentMonthCalls,
        currentMonthBookings,
        provisioningStatus: tenant.provisioning_status || 'pending',
        deploymentTarget: tenant.deployment_target || 'fly.io · ord',
        lastHealthCheckAt: tenant.last_health_check_at || tenant.updated_at,
      }
    })

    // Get total count for pagination
    let countQuery = adminSupabase
      .from('core_tenants')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)

    if (status) {
      countQuery = countQuery.eq('account_status', status)
    }

    const { count: totalCount } = await countQuery

    return createPaginatedResponse(
      enrichedTenants,
      totalCount || enrichedTenants.length,
      limit,
      offset
    )
  })
)

// Request body schema for POST
const createTenantBodySchema = z.object({
  firm_name: z.string().min(1),
  firm_legal_name: z.string().optional(),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  primary_contact_name: z.string().optional(),
  primary_contact_email: CommonSchemas.email,
  primary_contact_phone: CommonSchemas.phone.optional(),
  street_address: z.string().optional(),
  city: z.string().optional(),
  state_code: z.string().optional(),
  zip_code: z.string().optional(),
  country: z.string().default('US'),
  practice_areas: z.array(z.string()).default([]),
  account_status: CommonSchemas.accountStatus.default('trial'),
  region: z.string().default('US · CA'),
})

/**
 * POST /api/v1/tenants
 * Create a new tenant
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
    const body = await validateBody(request, createTenantBodySchema)
    const user = (request as any).user

    logger.info('Creating tenant', { slug: body.slug, user_id: user.id })

    // Check if slug already exists
    const { data: existing } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('slug', slug)
      .is('deleted_at', null)
      .single()

    if (existing) {
      throw ApiErrors.CONFLICT('Slug already exists')
    }

    // Generate tenant_id from slug
    const tenant_id = body.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-')

    const tenantData = {
      tenant_id,
      firm_name: body.firm_name,
      firm_legal_name: body.firm_legal_name || body.firm_name,
      slug: body.slug,
      primary_contact_name: body.primary_contact_name || null,
      primary_contact_email: body.primary_contact_email,
      primary_contact_phone: body.primary_contact_phone || null,
      street_address: body.street_address || null,
      city: body.city || null,
      state_code: body.state_code || null,
      zip_code: body.zip_code || null,
      country: body.country,
      practice_areas: body.practice_areas,
      account_status: body.account_status,
      region: body.region,
      created_by: user.id,
    }

    const { data: tenant, error } = await adminSupabase
      .from('core_tenants')
      .insert(tenantData)
      .select()
      .single()

    if (error) {
      logger.error('Error creating tenant', error)
      throw ApiErrors.DATABASE_ERROR('Failed to create tenant', error)
    }

    logger.info('Tenant created successfully', { tenant_id: tenant.tenant_id })

    return createSuccessResponse(tenant, 201)
  })
)

