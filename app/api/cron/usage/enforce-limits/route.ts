import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/cron/usage/enforce-limits
 * 
 * Scheduled job to check usage limits and block tenants that have exceeded them
 * This endpoint should be called by a cron job (e.g., Vercel Cron, external scheduler)
 * 
 * Runs hourly to:
 * 1. Check current month usage for all active tenants
 * 2. Compare against plan limits and tenant-specific overrides
 * 3. Block access if limits exceeded (set account_status to 'suspended')
 * 4. Send notifications to tenants and admins
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret (if using Vercel Cron or similar)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthStartStr = monthStart.toISOString().split('T')[0]

    const tenantsBlocked: string[] = []
    const tenantsWarned: string[] = []
    const errors: string[] = []

    // Get all active tenants with their subscriptions and plans
    const { data: tenants, error: tenantsError } = await adminSupabase
      .from('core_tenants')
      .select(`
        tenant_id,
        firm_name,
        account_status,
        primary_contact_email,
        pricing_subscriptions!inner(
          subscription_id,
          plan_id,
          status,
          pricing_tiers!inner(
            plan_id,
            max_monthly_calls,
            max_users,
            max_storage_gb,
            max_api_requests_per_day
          )
        )
      `)
      .eq('account_status', 'active')
      .eq('pricing_subscriptions.status', 'active')
      .is('deleted_at', null)

    if (tenantsError) {
      logger.error('Error fetching tenants:', tenantsError)
      return NextResponse.json({ error: tenantsError.message }, { status: 500 })
    }

    if (!tenants || tenants.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No active tenants to check',
        tenants_checked: 0,
      })
    }

    // Check each tenant's usage
    for (const tenant of tenants) {
      try {
        const subscription = tenant.pricing_subscriptions?.[0]
        if (!subscription || !subscription.pricing_tiers) continue

        const plan = subscription.pricing_tiers

        // Get tenant-specific limit overrides
        const { data: limitOverrides } = await adminSupabase
          .from('tenant_settings')
          .select('setting_key, setting_value')
          .eq('tenant_id', tenant.tenant_id)
          .eq('category', 'usage')
          .in('setting_key', ['max_monthly_calls', 'max_users', 'max_storage_gb', 'max_api_requests_per_day'])

        const overrides: Record<string, number | null> = {}
        limitOverrides?.forEach((override: any) => {
          overrides[override.setting_key] = override.setting_value
        })

        // Get current month usage
        const { data: usageMetrics } = await adminSupabase
          .from('usage_metrics')
          .select('metric_type, metric_value')
          .eq('tenant_id', tenant.tenant_id)
          .gte('metric_date', monthStartStr)
          .is('deleted_at', null)

        // Aggregate usage by type
        const usageByType: Record<string, number> = {}
        usageMetrics?.forEach((m: any) => {
          const type = m.metric_type
          usageByType[type] = (usageByType[type] || 0) + parseFloat(String(m.metric_value || 0))
        })

        // Check limits
        const limits: Array<{ name: string; current: number; limit: number | null; exceeded: boolean }> = []

        // Check calls limit
        const callsLimit = overrides['max_monthly_calls'] ?? plan.max_monthly_calls ?? null
        const callsUsed = usageByType['calls_intake'] || 0
        if (callsLimit !== null && callsUsed > callsLimit) {
          limits.push({ name: 'calls', current: callsUsed, limit: callsLimit, exceeded: true })
        } else if (callsLimit !== null && callsUsed >= callsLimit * 0.9) {
          limits.push({ name: 'calls', current: callsUsed, limit: callsLimit, exceeded: false })
        }

        // Check storage limit
        const storageLimit = overrides['max_storage_gb'] ?? plan.max_storage_gb ?? null
        const storageUsed = usageByType['storage_gb'] || 0
        if (storageLimit !== null && storageUsed > storageLimit) {
          limits.push({ name: 'storage', current: storageUsed, limit: storageLimit, exceeded: true })
        }

        // Check API requests limit (daily, so multiply by days in month)
        const apiLimit = overrides['max_api_requests_per_day'] ?? plan.max_api_requests_per_day ?? null
        const apiUsed = usageByType['api_requests'] || 0
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
        const apiLimitMonthly = apiLimit ? apiLimit * daysInMonth : null
        if (apiLimitMonthly !== null && apiUsed > apiLimitMonthly) {
          limits.push({ name: 'api_requests', current: apiUsed, limit: apiLimitMonthly, exceeded: true })
        }

        // If any limit exceeded, suspend tenant
        const exceededLimits = limits.filter((l) => l.exceeded)
        if (exceededLimits.length > 0) {
          // Suspend tenant
          await adminSupabase
            .from('core_tenants')
            .update({
              account_status: 'suspended',
              account_status_reason: `Usage limit exceeded: ${exceededLimits.map((l) => l.name).join(', ')}`,
              updated_at: new Date().toISOString(),
            })
            .eq('tenant_id', tenant.tenant_id)

          // Queue notification
          await adminSupabase.from('system_notifications').insert({
            target_type: 'tenant',
            target_id: tenant.tenant_id,
            target_email: tenant.primary_contact_email,
            notification_type: 'usage_limit_reached',
            subject: `Account Suspended - Usage Limit Exceeded`,
            message: `Your account has been suspended due to exceeding usage limits: ${exceededLimits.map((l) => `${l.name} (${l.current}/${l.limit})`).join(', ')}. Please contact support to upgrade your plan.`,
            delivery_method: 'email',
            priority: 'urgent',
          } as any)

          tenantsBlocked.push(tenant.tenant_id)
        } else {
          // Check for warnings (80% of limit)
          const warningLimits = limits.filter((l) => !l.exceeded && l.current >= (l.limit || 0) * 0.8)
          if (warningLimits.length > 0) {
            // Queue warning notification
            await adminSupabase.from('system_notifications').insert({
              target_type: 'tenant',
              target_id: tenant.tenant_id,
              target_email: tenant.primary_contact_email,
              notification_type: 'usage_limit_reached',
              subject: `Usage Limit Warning - ${tenant.firm_name}`,
              message: `You are approaching your usage limits: ${warningLimits.map((l) => `${l.name} (${l.current}/${l.limit})`).join(', ')}. Consider upgrading your plan.`,
              delivery_method: 'email',
              priority: 'high',
            } as any)

            tenantsWarned.push(tenant.tenant_id)
          }
        }
      } catch (error: any) {
        logger.error(`Error checking limits for tenant ${tenant.tenant_id}:`, { error })
        errors.push(`Tenant ${tenant.tenant_id}: ${error.message}`)
      }
    }

    return NextResponse.json({
      success: true,
      tenants_checked: tenants?.length || 0,
      tenants_blocked: tenantsBlocked.length,
      tenants_warned: tenantsWarned.length,
      blocked_tenant_ids: tenantsBlocked,
      warned_tenant_ids: tenantsWarned,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error: any) {
    logger.error('Error in usage limit enforcement job:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

