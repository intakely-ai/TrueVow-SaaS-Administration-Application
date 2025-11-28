import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/tenants/[tenant_id]/usage-limits
 * Get usage limits and current usage for a tenant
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

    // Fetch tenant's active subscription and plan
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

    // Get current month start
    const now = new Date()
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const currentMonthStartStr = currentMonthStart.toISOString().split('T')[0]

    // Fetch current month usage metrics
    const { data: usageMetrics } = await adminSupabase
      .from('usage_metrics')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .gte('metric_date', currentMonthStartStr)
      .order('metric_date', { ascending: false })

    // Aggregate usage by metric type
    const usageByType: Record<string, number> = {}
    usageMetrics?.forEach((metric: any) => {
      const type = metric.metric_type || 'unknown'
      usageByType[type] = (usageByType[type] || 0) + (metric.metric_value || 0)
    })

    // Check for tenant-specific overrides
    const { data: limitOverrides } = await adminSupabase
      .from('tenant_settings')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .eq('category', 'usage')

    const overrides: Record<string, number | null> = {}
    limitOverrides?.forEach((override: any) => {
      if (override.setting_key.startsWith('max_')) {
        const key = override.setting_key.replace('max_', '')
        overrides[key] = override.setting_value as number
      }
    })

    // Build limits object
    const limits: any = {
      calls: {
        current: usageByType['calls_intake'] || 0,
        limit: overrides['monthly_calls'] ?? plan.max_monthly_calls ?? null,
        unit: 'calls',
        label: 'Monthly Calls',
      },
      users: {
        current: usageByType['users_active'] || 0,
        limit: overrides['users'] ?? plan.max_users ?? null,
        unit: 'users',
        label: 'Active Users',
      },
      storage: {
        current: usageByType['storage_gb'] || 0,
        limit: overrides['storage_gb'] ?? plan.max_storage_gb ?? null,
        unit: 'GB',
        label: 'Storage',
      },
      apiRequests: {
        current: usageByType['api_requests'] || 0,
        limit: overrides['api_requests_per_day'] ?? plan.max_api_requests_per_day ?? null,
        unit: 'requests/day',
        label: 'API Requests',
      },
    }

    // Calculate percentages and exceeded status
    Object.keys(limits).forEach((key) => {
      const limit = limits[key]
      if (limit.limit !== null) {
        limit.percentage = Math.min(100, Math.round((limit.current / limit.limit) * 100))
        limit.exceeded = limit.current > limit.limit
        limit.warning = limit.percentage >= 80
      } else {
        limit.percentage = 0
        limit.exceeded = false
        limit.warning = false
      }
    })

    return NextResponse.json({
      limits,
      plan: {
        plan_id: plan.plan_id,
        plan_name: plan.plan_name,
        plan_slug: plan.plan_slug,
        tier_name: plan.tier_name,
      },
      hasOverrides: Object.keys(overrides).length > 0,
    })
  } catch (error: any) {
    console.error('Error fetching usage limits:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/tenants/[tenant_id]/usage-limits
 * Update usage limits for a tenant (create/update overrides)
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
    const { limitType, limitValue, unlimited } = body

    if (!limitType) {
      return NextResponse.json({ error: 'Missing limitType' }, { status: 400 })
    }

    // Map limit types to setting keys
    const settingKeyMap: Record<string, string> = {
      calls: 'max_monthly_calls',
      users: 'max_users',
      storage: 'max_storage_gb',
      apiRequests: 'max_api_requests_per_day',
    }

    const settingKey = settingKeyMap[limitType]
    if (!settingKey) {
      return NextResponse.json({ error: 'Invalid limitType' }, { status: 400 })
    }

    // Check if override already exists
    const { data: existing } = await adminSupabase
      .from('tenant_settings')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .eq('category', 'usage')
      .eq('setting_key', settingKey)
      .single()

    const value = unlimited ? null : (limitValue ?? null)

    if (existing) {
      if (value === null) {
        // Remove override (delete it)
        const { error } = await adminSupabase
          .from('tenant_settings')
          .delete()
          .eq('setting_id', existing.setting_id)

        if (error) {
          console.error('Error deleting limit override:', error)
          return NextResponse.json({ error: error.message }, { status: 500 })
        }
      } else {
        // Update existing override
        const { error } = await adminSupabase
          .from('tenant_settings')
          .update({
            setting_value: value,
            updated_at: new Date().toISOString(),
            updated_by: user.id,
          })
          .eq('setting_id', existing.setting_id)

        if (error) {
          console.error('Error updating limit override:', error)
          return NextResponse.json({ error: error.message }, { status: 500 })
        }
      }
    } else if (value !== null) {
      // Create new override
      const { error } = await adminSupabase
        .from('tenant_settings')
        .insert({
          tenant_id: params.tenant_id,
          category: 'usage',
          setting_key: settingKey,
          setting_value: value,
          setting_type: 'number',
          description: `Override for ${limitType} limit`,
          is_editable_by_tenant: false,
          created_by: user.id,
        })

      if (error) {
        console.error('Error creating limit override:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'usage_limits',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      old_value: { [settingKey]: existing?.setting_value },
      new_value: { [settingKey]: value },
    } as any)

    return NextResponse.json({ success: true, limitType, limitValue: value })
  } catch (error: any) {
    console.error('Error updating usage limits:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

