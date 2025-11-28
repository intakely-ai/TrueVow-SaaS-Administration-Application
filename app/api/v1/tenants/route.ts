import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/tenants
 * Get all tenants with full overview data (subscriptions, usage, etc.)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  try {
    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '100')
    const offset = parseInt(searchParams.get('offset') || '0')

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
      console.error('Error fetching tenants:', tenantsError)
      return NextResponse.json({ error: tenantsError.message }, { status: 500 })
    }

    if (!tenants || tenants.length === 0) {
      return NextResponse.json({ tenants: [], count: 0 })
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

    return NextResponse.json({ tenants: enrichedTenants, count: enrichedTenants.length })
  } catch (error: any) {
    console.error('Unexpected error in GET /api/v1/tenants:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/tenants
 * Create a new tenant
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      firm_name,
      firm_legal_name,
      slug,
      primary_contact_name,
      primary_contact_email,
      primary_contact_phone,
      street_address,
      city,
      state_code,
      zip_code,
      country,
      practice_areas,
      account_status,
      region,
    } = body

    if (!firm_name || !slug || !primary_contact_email) {
      return NextResponse.json(
        { error: 'Missing required fields: firm_name, slug, primary_contact_email' },
        { status: 400 }
      )
    }

    // Check if slug already exists
    const { data: existing } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('slug', slug)
      .is('deleted_at', null)
      .single()

    if (existing) {
      return NextResponse.json({ error: 'Slug already exists' }, { status: 400 })
    }

    // Generate tenant_id from slug or use UUID
    const tenant_id = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-')

    const tenantData: any = {
      tenant_id,
      firm_name,
      firm_legal_name: firm_legal_name || firm_name,
      slug,
      primary_contact_name: primary_contact_name || null,
      primary_contact_email,
      primary_contact_phone: primary_contact_phone || null,
      street_address: street_address || null,
      city: city || null,
      state_code: state_code || null,
      zip_code: zip_code || null,
      country: country || 'US',
      practice_areas: practice_areas || [],
      account_status: account_status || 'trial',
      region: region || 'US · CA',
      created_by: user.id,
    }

    const { data: tenant, error } = await adminSupabase
      .from('core_tenants')
      .insert(tenantData)
      .select()
      .single()

    if (error) {
      console.error('Error creating tenant:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ tenant }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating tenant:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

