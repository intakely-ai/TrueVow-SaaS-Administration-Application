import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

// GET /api/tenants - List all tenants
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = adminSupabase
      .from('core_tenants')
      .select('*')
      .eq('deleted_at', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, count: data?.length || 0 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/tenants - Create a new tenant
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      firm_name,
      slug,
      primary_contact_email,
      primary_contact_phone,
      primary_county,
      primary_state,
      firm_type,
      status,
    } = body

    // Validate required fields
    if (!firm_name || !slug || !primary_contact_email) {
      return NextResponse.json(
        { error: 'Missing required fields: firm_name, slug, primary_contact_email' },
        { status: 400 }
      )
    }

    // Create tenant
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .insert({
        firm_name,
        slug,
        primary_contact_email,
        primary_contact_phone,
        primary_county,
        primary_state,
        firm_type: firm_type || 'small_firm',
        status: status || 'trial',
        trial_start_date: status === 'trial' ? new Date().toISOString().split('T')[0] : null,
        trial_end_date: status === 'trial' 
          ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          : null,
        created_by: user.id,
      })
      .select()
      .single()

    if (tenantError) {
      return NextResponse.json({ error: tenantError.message }, { status: 500 })
    }

    // Create trial subscription if status is trial
    if (status === 'trial') {
      const { data: trialPlan } = await adminSupabase
        .from('pricing_tiers')
        .select('tier_id')
        .eq('tier_code', 'free_trial')
        .single()

      if (trialPlan) {
        await adminSupabase
          .from('pricing_subscriptions')
          .insert({
            tenant_id: tenant.tenant_id,
            pricing_tier_id: trialPlan.tier_id,
            status: 'active',
            billing_cycle_start: new Date().toISOString().split('T')[0],
            billing_cycle_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            price_per_booking: 0,
            created_by: user.id,
          })
      }
    }

    return NextResponse.json({ data: tenant }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

