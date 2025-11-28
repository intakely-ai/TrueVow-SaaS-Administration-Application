import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/admin/tenant-instances
 * Get all tenant app instances with provisioning status
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')

    let query = adminSupabase
      .from('core_tenants')
      .select(`
        tenant_id,
        firm_name,
        firm_slug,
        account_status,
        tenant_database_url,
        tenant_database_region,
        tenant_database_size_gb,
        tenant_database_connection_limit,
        onboarding_completed,
        onboarding_step,
        activated_at,
        created_at
      `)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('account_status', status)
    }

    const { data: tenants, error } = await query

    if (error) {
      console.error('Error fetching tenant instances:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Get health status from system_health_checks for each tenant
    const instances = await Promise.all(
      (tenants || []).map(async (tenant: any) => {
        // Get latest health check for this tenant's database
        const { data: healthCheck } = await adminSupabase
          .from('system_health_checks')
          .select('status, checked_at')
          .eq('check_name', `tenant_${tenant.tenant_id}_database`)
          .order('checked_at', { ascending: false })
          .limit(1)
          .single()

        return {
          ...tenant,
          health_status: healthCheck?.status || null,
          last_health_check: healthCheck?.checked_at || null,
        }
      })
    )

    return NextResponse.json({ instances })
  } catch (error: any) {
    console.error('Error fetching tenant instances:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
