import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/billing/usage-pricing-rules
 * Get all usage pricing rules
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const planId = searchParams.get('plan_id')
    const metricType = searchParams.get('metric_type')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('billing_usage_pricing_rules')
      .select(`
        *,
        pricing_tiers:tier_id (
          tier_id,
          tier_name,
          tier_code
        )
      `)
      .order('created_at', { ascending: false })

    if (planId) {
      query = query.eq('plan_id', planId)
    }
    if (metricType) {
      query = query.eq('metric_type', metricType)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching usage pricing rules:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ rules: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/billing/usage-pricing-rules:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/billing/usage-pricing-rules
 * Create new usage pricing rule
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      plan_id,
      metric_type,
      pricing_model,
      base_price_per_unit,
      included_units = 0,
      tier_1_max,
      tier_1_price,
      tier_2_max,
      tier_2_price,
      tier_3_price,
      effective_date,
      expires_date
    } = body

    if (!plan_id || !metric_type || !pricing_model || !base_price_per_unit) {
      return NextResponse.json(
        { error: 'Missing required fields: plan_id, metric_type, pricing_model, base_price_per_unit' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('billing_usage_pricing_rules')
      .insert({
        plan_id,
        metric_type,
        pricing_model,
        base_price_per_unit,
        included_units,
        tier_1_max,
        tier_1_price,
        tier_2_max,
        tier_2_price,
        tier_3_price,
        effective_date: effective_date || new Date().toISOString().split('T')[0],
        expires_date,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating usage pricing rule:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ rule: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/billing/usage-pricing-rules:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

