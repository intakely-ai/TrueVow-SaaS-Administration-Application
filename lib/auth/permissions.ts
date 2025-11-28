/**
 * Permission Checking Utility
 * Role-based access control for admin endpoints
 */

import { adminSupabase } from '@/lib/supabaseClient'

export type UserRole = 'support' | 'admin' | 'super_admin'

export interface Permission {
  resource: string
  action: 'read' | 'write' | 'delete' | 'manage'
}

/**
 * Check if user has required role
 */
export function hasRole(userRole: string | null | undefined, requiredRoles: UserRole[]): boolean {
  if (!userRole) return false
  return requiredRoles.includes(userRole as UserRole)
}

/**
 * Check if user has permission for a resource
 */
export async function hasPermission(
  userId: string,
  permission: Permission
): Promise<boolean> {
  try {
    // Get user role
    const { data: user, error } = await adminSupabase
      .from('system_admin_users')
      .select('role')
      .eq('admin_id', userId)
      .is('deleted_at', null)
      .single()

    if (error || !user) {
      return false
    }

    const role = user.role as UserRole

    // Super admin has all permissions
    if (role === 'super_admin') {
      return true
    }

    // Admin has most permissions except sensitive operations
    if (role === 'admin') {
      // Admins can't delete system admin users or manage encryption keys
      if (permission.resource === 'system_admin_users' && permission.action === 'delete') {
        return false
      }
      if (permission.resource === 'encryption_keys' && permission.action === 'manage') {
        return false
      }
      return true
    }

    // Support role has limited permissions
    if (role === 'support') {
      const supportPermissions = [
        { resource: 'support_tickets', action: 'read' },
        { resource: 'support_tickets', action: 'write' },
        { resource: 'support_messages', action: 'read' },
        { resource: 'support_messages', action: 'write' },
        { resource: 'core_tenants', action: 'read' },
        { resource: 'core_contacts', action: 'read' },
      ]

      return supportPermissions.some(
        (p) => p.resource === permission.resource && p.action === permission.action
      )
    }

    return false
  } catch (error) {
    console.error('Error checking permission:', error)
    return false
  }
}

/**
 * Require permission middleware
 */
export async function requirePermission(
  userId: string | null | undefined,
  permission: Permission
): Promise<void> {
  if (!userId) {
    throw new Error('Unauthorized: User not authenticated')
  }

  const hasAccess = await hasPermission(userId, permission)
  if (!hasAccess) {
    throw new Error(`Forbidden: User does not have ${permission.action} permission for ${permission.resource}`)
  }
}

/**
 * Require role middleware
 */
export function requireRole(
  userRole: string | null | undefined,
  requiredRoles: UserRole[]
): void {
  if (!userRole) {
    throw new Error('Unauthorized: User not authenticated')
  }

  if (!hasRole(userRole, requiredRoles)) {
    throw new Error(`Forbidden: User role '${userRole}' does not have required permissions`)
  }
}

/**
 * Get user role from database
 */
export async function getUserRole(userId: string): Promise<UserRole | null> {
  try {
    const { data: user, error } = await adminSupabase
      .from('system_admin_users')
      .select('role')
      .eq('admin_id', userId)
      .is('deleted_at', null)
      .single()

    if (error || !user) {
      return null
    }

    return user.role as UserRole
  } catch (error) {
    console.error('Error getting user role:', error)
    return null
  }
}

