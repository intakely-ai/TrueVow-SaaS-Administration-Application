import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/tenants/[tenant_id]/subscription
 * Get current subscription for a tenant
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: subscription, error } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        pricing_tiers!inner(*)
      `)
      .eq('tenant_id', params.tenant_id)
      .eq('status', 'active')
      .is('deleted_at', null)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'No active subscription found' }, { status: 404 })
      }
      console.error('Error fetching subscription:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      subscription: {
        subscription_id: subscription.subscription_id,
        plan_id: subscription.plan_id,
        status: subscription.status,
        stripe_customer_id: subscription.stripe_customer_id,
        stripe_subscription_id: subscription.stripe_subscription_id,
        effective_price_monthly: parseFloat(String(subscription.effective_price_monthly || subscription.actual_price_monthly || 0)),
        billing_cycle_start: subscription.billing_cycle_start,
        billing_cycle_end: subscription.billing_cycle_end,
        next_billing_date: subscription.next_billing_date,
        plan: {
          plan_id: subscription.pricing_tiers.plan_id,
          plan_name: subscription.pricing_tiers.plan_name,
          plan_slug: subscription.pricing_tiers.plan_slug,
          tier_name: subscription.pricing_tiers.tier_name,
          base_price_monthly: parseFloat(String(subscription.pricing_tiers.base_price_monthly)),
          max_monthly_calls: subscription.pricing_tiers.max_monthly_calls,
          max_users: subscription.pricing_tiers.max_users,
          max_storage_gb: subscription.pricing_tiers.max_storage_gb,
        },
      },
    })
  } catch (error: any) {
    console.error('Error fetching subscription:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

