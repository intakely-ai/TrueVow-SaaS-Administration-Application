import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/admin/tenant-instances/[tenant_id]/health
 * Check health of a specific tenant app instance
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

    // Get tenant info
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name, tenant_database_url, account_status')
      .eq('tenant_id', params.tenant_id)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    const startTime = Date.now()
    let status: 'healthy' | 'degraded' | 'down' = 'healthy'
    let errorMessage: string | null = null
    let errorCount = 0

    try {
      // Test database connection by querying a simple table
      // Note: In production, you'd use the tenant's actual database connection
      // For now, we'll check if the tenant account exists and is active
      if (tenant.account_status === 'suspended' || tenant.account_status === 'cancelled') {
        status = 'down'
        errorMessage = `Tenant account is ${tenant.account_status}`
        errorCount = 1
      } else {
        // Try to query tenant's subscription to verify database access
        const { error: subError } = await adminSupabase
          .from('pricing_subscriptions')
          .select('subscription_id')
          .eq('tenant_id', params.tenant_id)
          .limit(1)

        if (subError) {
          status = 'degraded'
          errorMessage = `Database query failed: ${subError.message}`
          errorCount = 1
        }
      }
    } catch (error: any) {
      status = 'down'
      errorMessage = error.message
      errorCount = 1
    }

    const responseTime = Date.now() - startTime

    // Save health check result
    const { data: healthCheck, error: saveError } = await adminSupabase
      .from('system_health_checks')
      .insert({
        check_name: `tenant_${params.tenant_id}_database`,
        check_type: 'database',
        status,
        response_time_ms: responseTime,
        error_count: errorCount,
        error_message: errorMessage,
        details: {
          tenant_id: params.tenant_id,
          firm_name: tenant.firm_name,
          account_status: tenant.account_status,
        },
      })
      .select()
      .single()

    if (saveError) {
      logger.error('Error saving health check:', saveError)
      return NextResponse.json({ error: saveError.message }, { status: 500 })
    }

    return NextResponse.json({ health_check: healthCheck })
  } catch (error: any) {
    logger.error('Error checking tenant instance health:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

