import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/billing/subscriptions
 * Get all subscriptions with tenant details
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const planType = searchParams.get('plan_type')

    let query = adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        core_tenants (
          tenant_id,
          firm_name,
          primary_contact_email
        ),
        pricing_tiers (
          tier_name,
          tier_slug,
          monthly_price,
          price_per_unit
        )
      `)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    if (planType && planType !== 'all') {
      query = query.eq('pricing_tiers.tier_slug', planType)
    }

    const { data: subscriptions, error } = await query

    if (error) {
      console.error('Error fetching subscriptions:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Transform to frontend format
    const transformed = (subscriptions || []).map((sub: any) => ({
      id: sub.subscription_id,
      tenantId: sub.tenant_id,
      firmName: sub.core_tenants?.firm_name || 'Unknown',
      planType: sub.pricing_tiers?.tier_slug || 'unknown',
      planName: sub.pricing_tiers?.tier_name || 'Unknown',
      status: sub.status,
      currentPeriodStart: sub.current_period_start,
      currentPeriodEnd: sub.current_period_end,
      pricePerUnit: sub.pricing_tiers?.price_per_unit || 0,
      monthlyPrice: sub.pricing_tiers?.monthly_price || 0,
      nextBillingDate: sub.current_period_end,
      autoRenew: sub.status === 'active',
      stripeSubscriptionId: sub.stripe_subscription_id,
      stripeCustomerId: sub.stripe_customer_id,
    }))

    return NextResponse.json({ subscriptions: transformed })
  } catch (error: any) {
    console.error('Error fetching subscriptions:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
