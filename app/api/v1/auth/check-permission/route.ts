import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * Role-based permission mapping
 */
const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: [
    'view_all_tickets',
    'reply_to_tickets',
    'assign_tickets',
    'delete_tickets',
    'view_all_tenants',
    'manage_users',
  ],
  sales: [
    'view_tickets',
    'reply_to_tickets',
    'view_tenant_info',
  ],
  customer_success: [
    'view_tickets',
    'reply_to_tickets',
    'assign_tickets',
    'view_tenant_info',
  ],
  support: [
    'view_tickets',
    'reply_to_tickets',
    'assign_tickets',
    'view_tenant_info',
  ],
  finance: [
    'view_billing_tickets',
    'view_tenant_info',
  ],
  marketing: [
    'view_marketing_tickets',
    'view_tenant_info',
  ],
  management: [
    'view_all_tickets',
    'view_tenant_info',
  ],
}

/**
 * GET /api/v1/auth/check-permission
 * Check if current user has a specific permission
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json({ hasPermission: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const permission = searchParams.get('permission')

    if (!permission) {
      return NextResponse.json({ error: 'Permission parameter required' }, { status: 400 })
    }

    // Get user role from database
    const { data: userData } = await adminSupabase
      .from('core_users')
      .select('role')
      .eq('id', user.id)
      .single()

    const userRole = userData?.role || 'user'

    // Check if role has permission
    const rolePermissions = ROLE_PERMISSIONS[userRole] || []
    const hasPermission = rolePermissions.includes(permission) || userRole === 'admin'

    return NextResponse.json({
      hasPermission,
      role: userRole,
      permission,
    })
  } catch (error: any) {
    console.error('Error checking permission:', error)
    return NextResponse.json({ hasPermission: false, error: 'Internal server error' }, { status: 500 })
  }
}

