import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/plans
 * Get all available subscription plans
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const activeOnly = searchParams.get('active_only') !== 'false'

    let query = adminSupabase
      .from('pricing_tiers')
      .select('*')
      .is('deleted_at', null)
      .order('tier_level', { ascending: true })

    if (activeOnly) {
      query = query.eq('is_active', true)
    }

    const { data: plans, error } = await query

    if (error) {
      console.error('Error fetching plans:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      plans: plans?.map((plan: any) => ({
        plan_id: plan.plan_id,
        plan_name: plan.plan_name,
        plan_slug: plan.plan_slug,
        tier_name: plan.tier_name,
        tier_level: plan.tier_level,
        base_price_monthly: parseFloat(String(plan.base_price_monthly)),
        plan_description: plan.plan_description,
        max_monthly_calls: plan.max_monthly_calls,
        max_users: plan.max_users,
        max_storage_gb: plan.max_storage_gb,
        module_intake_enabled: plan.module_intake_enabled,
        module_draft_enabled: plan.module_draft_enabled,
        module_settle_enabled: plan.module_settle_enabled,
        module_connect_enabled: plan.module_connect_enabled,
      })) || [],
    })
  } catch (error: any) {
    console.error('Error fetching plans:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

