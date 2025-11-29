import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/tenants/[tenant_id]/modules
 * Get module access status for a tenant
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

    // Fetch tenant's active subscription
    const { data: subscription } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        plan:pricing_tiers(*)
      `)
      .eq('tenant_id', params.tenant_id)
      .eq('status', 'active')
      .single()

    if (!subscription || !subscription.plan) {
      return NextResponse.json({ error: 'No active subscription found' }, { status: 404 })
    }

    const plan = subscription.plan

    // Check for tenant-specific module overrides in tenant_settings
    const { data: moduleOverrides } = await adminSupabase
      .from('tenant_settings')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .eq('category', 'modules')

    // Build module access object
    const modules = {
      intake: {
        enabled: plan.module_intake_enabled || false,
        requiredPlan: 'all',
        canOverride: false,
        isOverridden: false,
      },
      draft: {
        enabled: plan.module_draft_enabled || false,
        requiredPlan: 'pro',
        canOverride: true,
        isOverridden: moduleOverrides?.some((o: any) => o.setting_key === 'module_draft_enabled') || false,
      },
      settle: {
        enabled: plan.module_settle_enabled || false,
        requiredPlan: 'enterprise',
        canOverride: true,
        isOverridden: moduleOverrides?.some((o: any) => o.setting_key === 'module_settle_enabled') || false,
      },
      connect: {
        enabled: plan.module_connect_enabled || false,
        requiredPlan: 'enterprise',
        canOverride: true,
        isOverridden: moduleOverrides?.some((o: any) => o.setting_key === 'module_connect_enabled') || false,
      },
      verify: {
        enabled: plan.module_verify_enabled || false,
        requiredPlan: 'enterprise',
        canOverride: true,
        isOverridden: moduleOverrides?.some((o: any) => o.setting_key === 'module_verify_enabled') || false,
      },
    }

    // Apply overrides if they exist
    moduleOverrides?.forEach((override: any) => {
      const moduleKey = override.setting_key.replace('module_', '').replace('_enabled', '')
      if (modules[moduleKey as keyof typeof modules]) {
        modules[moduleKey as keyof typeof modules].enabled = override.setting_value as boolean
        modules[moduleKey as keyof typeof modules].isOverridden = true
      }
    })

    return NextResponse.json({
      modules,
      plan: {
        plan_id: plan.plan_id,
        plan_name: plan.plan_name,
        plan_slug: plan.plan_slug,
        tier_name: plan.tier_name,
      },
    })
  } catch (error: any) {
    logger.error('Error fetching module access:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/tenants/[tenant_id]/modules
 * Update module access for a tenant (enable/disable modules)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { module, enabled } = body

    if (!module || typeof enabled !== 'boolean') {
      return NextResponse.json({ error: 'Missing module or enabled flag' }, { status: 400 })
    }

    const moduleKey = `module_${module}_enabled`

    // Check if override already exists
    const { data: existing } = await adminSupabase
      .from('tenant_settings')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .eq('category', 'modules')
      .eq('setting_key', moduleKey)
      .single()

    if (existing) {
      // Update existing override
      const { error } = await adminSupabase
        .from('tenant_settings')
        .update({
          setting_value: enabled,
          updated_at: new Date().toISOString(),
          updated_by: user.id,
        })
        .eq('setting_id', existing.setting_id)

      if (error) {
        logger.error('Error updating module override:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
    } else {
      // Create new override
      const { error } = await adminSupabase
        .from('tenant_settings')
        .insert({
          tenant_id: params.tenant_id,
          category: 'modules',
          setting_key: moduleKey,
          setting_value: enabled,
          setting_type: 'boolean',
          description: `Override for ${module} module access`,
          is_editable_by_tenant: false,
          created_by: user.id,
        })

      if (error) {
        logger.error('Error creating module override:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'module_access',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      old_value: { [moduleKey]: !enabled },
      new_value: { [moduleKey]: enabled },
    } as any)

    return NextResponse.json({ success: true, module, enabled })
  } catch (error: any) {
    logger.error('Error updating module access:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

