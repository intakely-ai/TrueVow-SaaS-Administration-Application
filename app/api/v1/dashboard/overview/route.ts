import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/dashboard/overview
 * Get dashboard overview data: MRR, ARR, tenant counts, growth, churn alerts
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Get date range (default: last 30 days)
    const searchParams = request.nextUrl.searchParams
    const days = parseInt(searchParams.get('days') || '30')

    // 1. Get tenant counts by status
    const { data: tenantCounts } = await adminSupabase
      .from('core_tenants')
      .select('account_status')
      .is('deleted_at', null)

    const tenantStats = {
      total: tenantCounts?.length || 0,
      active: tenantCounts?.filter((t: any) => t.account_status === 'active').length || 0,
      trial: tenantCounts?.filter((t: any) => t.account_status === 'trial').length || 0,
      at_risk: tenantCounts?.filter((t: any) => t.account_status === 'at_risk').length || 0,
      suspended: tenantCounts?.filter((t: any) => t.account_status === 'suspended').length || 0,
    }

    // 2. Get MRR and ARR from revenue metrics view
    const { data: revenueMetrics } = await adminSupabase
      .from('view_revenue_metrics')
      .select('*')
      .order('month', { ascending: false })
      .limit(12) // Last 12 months

    // Calculate current MRR (sum of all active subscriptions)
    // Handle both field names: effective_price_monthly (migration 004) or actual_price_monthly (migration 003)
    const { data: activeSubscriptions } = await adminSupabase
      .from('pricing_subscriptions')
      .select('*')
      .eq('status', 'active')
      .is('deleted_at', null)

    // Use effective_price_monthly if available, fallback to actual_price_monthly
    const currentMRR = activeSubscriptions?.reduce((sum: number, sub: any) => {
      const price = sub.effective_price_monthly ?? sub.actual_price_monthly ?? 0
      return sum + parseFloat(String(price))
    }, 0) || 0

    const arr = currentMRR * 12

    // 3. Get MRR trend (compare current month to previous month)
    const currentMonth = new Date()
    currentMonth.setDate(1)
    currentMonth.setHours(0, 0, 0, 0)

    const previousMonth = new Date(currentMonth)
    previousMonth.setMonth(previousMonth.getMonth() - 1)

    const currentMonthMRR = revenueMetrics?.find((r: any) => {
      const monthDate = new Date(r.month)
      return monthDate.getTime() === currentMonth.getTime()
    })

    const previousMonthMRR = revenueMetrics?.find((r: any) => {
      const monthDate = new Date(r.month)
      return monthDate.getTime() === previousMonth.getTime()
    })

    const previousMRR = parseFloat(String(previousMonthMRR?.mrr || 0))
    const mrrChange = previousMRR > 0
      ? ((currentMRR - previousMRR) / previousMRR) * 100
      : 0

    // 4. Get tenant growth data (last 7 months)
    const { data: tenantGrowth } = await adminSupabase
      .from('core_tenants')
      .select('created_at')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    // Group by month for last 7 months
    const now = new Date()
    const growthData: Array<{ month: string; count: number }> = []
    for (let i = 6; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthStr = monthDate.toISOString().slice(0, 7) // YYYY-MM
      const count = tenantGrowth?.filter((t: any) => {
        const created = new Date(t.created_at)
        return created.getFullYear() === monthDate.getFullYear() &&
               created.getMonth() === monthDate.getMonth()
      }).length || 0
      growthData.push({ month: monthStr, count })
    }

    // 5. Get churn risk alerts (trials expiring soon, past due subscriptions)
    const trialExpiringSoon = new Date()
    trialExpiringSoon.setDate(trialExpiringSoon.getDate() + 7) // Next 7 days

    const { data: expiringTrials } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name, trial_end_date')
      .eq('account_status', 'trial')
      .lte('trial_end_date', trialExpiringSoon.toISOString().split('T')[0])
      .is('deleted_at', null)
      .limit(10)

    const { data: pastDueSubscriptions } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        tenant_id,
        core_tenants!inner(firm_name)
      `)
      .eq('status', 'past_due')
      .is('deleted_at', null)
      .limit(10)

    // 6. Get recent activity (recent tenant creations, subscription changes)
    const { data: recentTenants } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name, created_at, account_status')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(5)

    // 7. Get total bookings and calls from usage metrics (current month)
    const currentMonthStart = new Date()
    currentMonthStart.setDate(1)
    currentMonthStart.setHours(0, 0, 0, 0)

    const { data: usageMetrics } = await adminSupabase
      .from('usage_metrics')
      .select('bookings_created, calls_handled')
      .gte('metric_date', currentMonthStart.toISOString().split('T')[0])

    const totalBookings = usageMetrics?.reduce((sum: number, m: any) => sum + (m.bookings_created || 0), 0) || 0
    const totalCalls = usageMetrics?.reduce((sum: number, m: any) => sum + (m.calls_handled || 0), 0) || 0

    return NextResponse.json({
      metrics: {
        activeTenants: tenantStats.active,
        totalTenants: tenantStats.total,
        trialTenants: tenantStats.trial,
        atRiskTenants: tenantStats.at_risk,
        suspendedTenants: tenantStats.suspended,
        monthlyRevenue: currentMRR,
        annualRevenue: arr,
        mrrChange: mrrChange.toFixed(1),
        mrrTrend: mrrChange >= 0 ? 'up' : 'down',
        totalBookings,
        totalCalls,
      },
      growth: {
        data: growthData,
        totalGrowth: growthData.reduce((sum, d) => sum + d.count, 0),
      },
      alerts: {
        expiringTrials: expiringTrials?.map((t: any) => ({
          tenant_id: t.tenant_id,
          firm_name: t.firm_name,
          trial_end_date: t.trial_end_date,
          days_remaining: Math.ceil((new Date(t.trial_end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
        })) || [],
        pastDueSubscriptions: pastDueSubscriptions?.map((s: any) => ({
          tenant_id: s.tenant_id,
          firm_name: s.core_tenants?.firm_name || 'Unknown',
        })) || [],
      },
      recentActivity: {
        newTenants: recentTenants?.map((t: any) => ({
          tenant_id: t.tenant_id,
          firm_name: t.firm_name,
          created_at: t.created_at,
          status: t.account_status,
        })) || [],
      },
      revenueHistory: revenueMetrics?.map((r: any) => ({
        month: r.month,
        mrr: parseFloat(r.mrr || 0),
        subscriber_count: r.subscriber_count,
        tier_name: r.tier_name,
      })) || [],
    })
  } catch (error: any) {
    logger.error('Error fetching dashboard overview:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

