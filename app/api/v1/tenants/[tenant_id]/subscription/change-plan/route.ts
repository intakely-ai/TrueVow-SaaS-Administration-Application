import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/tenants/[tenant_id]/subscription/change-plan
 * Change tenant's subscription plan (upgrade or downgrade)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { new_plan_id, effective_immediately = false } = body

    if (!new_plan_id) {
      return NextResponse.json({ error: 'new_plan_id is required' }, { status: 400 })
    }

    // Get current subscription
    const { data: currentSubscription, error: subError } = await adminSupabase
      .from('pricing_subscriptions')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .eq('status', 'active')
      .is('deleted_at', null)
      .single()

    if (subError || !currentSubscription) {
      return NextResponse.json({ error: 'No active subscription found' }, { status: 404 })
    }

    // Get new plan
    const { data: newPlan, error: planError } = await adminSupabase
      .from('pricing_tiers')
      .select('*')
      .eq('plan_id', new_plan_id)
      .eq('is_active', true)
      .single()

    if (planError || !newPlan) {
      return NextResponse.json({ error: 'Plan not found or inactive' }, { status: 404 })
    }

    if (currentSubscription.plan_id === new_plan_id) {
      return NextResponse.json({ error: 'Tenant is already on this plan' }, { status: 400 })
    }

    // Record plan change in pricing_subscription_history
    await adminSupabase.from('pricing_subscription_history').insert({
      subscription_id: currentSubscription.subscription_id,
      tenant_id: params.tenant_id,
      old_plan_id: currentSubscription.plan_id,
      new_plan_id: new_plan_id,
      change_type: 'plan_change',
      effective_date: effective_immediately ? new Date().toISOString().split('T')[0] : currentSubscription.billing_cycle_end,
      reason: 'Admin-initiated plan change',
      created_by: user.id,
    })

    if (effective_immediately) {
      // Update subscription immediately
      const { error: updateError } = await adminSupabase
        .from('pricing_subscriptions')
        .update({
          plan_id: new_plan_id,
          effective_price_monthly: newPlan.base_price_monthly,
          actual_price_monthly: newPlan.base_price_monthly,  // For compatibility
          updated_at: new Date().toISOString(),
          updated_by: user.id,
        })
        .eq('subscription_id', currentSubscription.subscription_id)

      if (updateError) {
        logger.error('Error updating subscription:', updateError)
        return NextResponse.json({ error: updateError.message }, { status: 500 })
      }
    } else {
      // Schedule change for end of billing cycle
      // Mark subscription to change at period end
      const { error: updateError } = await adminSupabase
        .from('pricing_subscriptions')
        .update({
          // Store pending plan change in metadata or use a separate field
          // For now, we'll just log it in pricing_subscription_history
          updated_at: new Date().toISOString(),
          updated_by: user.id,
        })
        .eq('subscription_id', currentSubscription.subscription_id)

      if (updateError) {
        logger.error('Error scheduling plan change:', updateError)
        return NextResponse.json({ error: updateError.message }, { status: 500 })
      }
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'billing',
      event_category: 'plan_change',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      old_value: { plan_id: currentSubscription.plan_id },
      new_value: { plan_id: new_plan_id, effective_immediately },
    } as any)

    return NextResponse.json({
      success: true,
      message: effective_immediately
        ? 'Plan changed successfully'
        : 'Plan change scheduled for end of billing cycle',
    })
  } catch (error: any) {
    logger.error('Error changing plan:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

