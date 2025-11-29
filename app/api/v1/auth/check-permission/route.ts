import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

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
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json({ hasPermission: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const permission = searchParams.get('permission')

    if (!permission) {
      throw ApiErrors.BAD_REQUEST('Permission parameter required')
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

    return createSuccessResponse({ hasPermission,
      role: userRole,
      permission,
     })
  } catch (error: any) {
    logger.error('Error checking permission:', error)
    return NextResponse.json({ hasPermission: false, error: 'Internal server error' }, { status: 500 })
  }
  })
)

