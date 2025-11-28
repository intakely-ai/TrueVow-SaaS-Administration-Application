/**
 * Role-Based Access Control (RBAC) Utilities
 * Defines roles, permissions, and access control logic
 */

import { adminSupabase } from '@/lib/supabaseClient'

// Define user roles
export const UserRoles = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  SALES: 'sales',
  CUSTOMER_SUCCESS: 'customer_success',
  SUPPORT: 'support',
  FINANCE: 'finance',
  MARKETING: 'marketing',
  MANAGEMENT: 'management',
} as const

export type UserRole = typeof UserRoles[keyof typeof UserRoles]

// Define permissions
export const Permissions = {
  // Support inbox permissions
  VIEW_INBOX: 'view_inbox',
  REPLY_TO_TICKETS: 'reply_to_tickets',
  ASSIGN_TICKETS: 'assign_tickets',
  CLOSE_TICKETS: 'close_tickets',
  VIEW_ALL_TICKETS: 'view_all_tickets',
  
  // Role-specific permissions
  VIEW_FINANCE_TICKETS: 'view_finance_tickets', // Finance can only see billing-related
  VIEW_MARKETING_TICKETS: 'view_marketing_tickets', // Marketing can only see marketing-related
  
  // Admin permissions
  MANAGE_USERS: 'manage_users',
  MANAGE_SETTINGS: 'manage_settings',
} as const

export type Permission = typeof Permissions[keyof typeof Permissions]

// Role-Permission mapping
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRoles.SUPER_ADMIN]: [
    // All permissions
    ...Object.values(Permissions),
  ],
  [UserRoles.ADMIN]: [
    Permissions.VIEW_INBOX,
    Permissions.REPLY_TO_TICKETS,
    Permissions.ASSIGN_TICKETS,
    Permissions.CLOSE_TICKETS,
    Permissions.VIEW_ALL_TICKETS,
    Permissions.MANAGE_USERS,
    Permissions.MANAGE_SETTINGS,
  ],
  [UserRoles.SALES]: [
    Permissions.VIEW_INBOX,
    Permissions.REPLY_TO_TICKETS,
    Permissions.VIEW_ALL_TICKETS,
  ],
  [UserRoles.CUSTOMER_SUCCESS]: [
    Permissions.VIEW_INBOX,
    Permissions.REPLY_TO_TICKETS,
    Permissions.ASSIGN_TICKETS,
    Permissions.CLOSE_TICKETS,
    Permissions.VIEW_ALL_TICKETS,
  ],
  [UserRoles.SUPPORT]: [
    Permissions.VIEW_INBOX,
    Permissions.REPLY_TO_TICKETS,
    Permissions.ASSIGN_TICKETS,
    Permissions.CLOSE_TICKETS,
    Permissions.VIEW_ALL_TICKETS,
  ],
  [UserRoles.FINANCE]: [
    Permissions.VIEW_INBOX,
    Permissions.VIEW_FINANCE_TICKETS, // Only billing-related tickets
  ],
  [UserRoles.MARKETING]: [
    Permissions.VIEW_INBOX,
    Permissions.VIEW_MARKETING_TICKETS, // Only marketing-related tickets
  ],
  [UserRoles.MANAGEMENT]: [
    Permissions.VIEW_INBOX,
    Permissions.VIEW_ALL_TICKETS, // Read-only access
  ],
}

// Role-based category filters
export const ROLE_CATEGORY_FILTERS: Record<UserRole, string[] | null> = {
  [UserRoles.SUPER_ADMIN]: null, // No filter - see all
  [UserRoles.ADMIN]: null, // No filter - see all
  [UserRoles.SALES]: null, // No filter - see all
  [UserRoles.CUSTOMER_SUCCESS]: null, // No filter - see all
  [UserRoles.SUPPORT]: null, // No filter - see all
  [UserRoles.FINANCE]: ['billing', 'payment', 'invoice', 'subscription'], // Only billing-related
  [UserRoles.MARKETING]: ['marketing', 'campaign', 'attribution', 'lead_generation'], // Only marketing-related
  [UserRoles.MANAGEMENT]: null, // No filter - see all (read-only)
}

/**
 * Get user role from database
 */
export async function getUserRole(userId: string): Promise<UserRole | null> {
  try {
    const { data, error } = await adminSupabase
      .from('core_users')
      .select('role')
      .eq('id', userId)
      .is('deleted_at', null)
      .single()

    if (error || !data) {
      return null
    }

    return data.role as UserRole
  } catch (error) {
    console.error('Error getting user role:', error)
    return null
  }
}

/**
 * Check if user has permission
 */
export async function hasPermission(userId: string, permission: Permission): Promise<boolean> {
  const role = await getUserRole(userId)
  if (!role) return false

  const rolePermissions = ROLE_PERMISSIONS[role] || []
  return rolePermissions.includes(permission)
}

/**
 * Check if user has any of the required roles
 */
export async function hasRole(userId: string, requiredRoles: UserRole[]): Promise<boolean> {
  const role = await getUserRole(userId)
  if (!role) return false

  return requiredRoles.includes(role)
}

/**
 * Get category filter for role
 */
export function getCategoryFilterForRole(role: UserRole): string[] | null {
  return ROLE_CATEGORY_FILTERS[role] || null
}

/**
 * Check if user can perform action
 */
export async function canPerformAction(
  userId: string,
  action: 'view' | 'reply' | 'assign' | 'close' | 'manage'
): Promise<boolean> {
  const role = await getUserRole(userId)
  if (!role) return false

  switch (action) {
    case 'view':
      return hasPermission(userId, Permissions.VIEW_INBOX)
    case 'reply':
      return hasPermission(userId, Permissions.REPLY_TO_TICKETS)
    case 'assign':
      return hasPermission(userId, Permissions.ASSIGN_TICKETS)
    case 'close':
      return hasPermission(userId, Permissions.CLOSE_TICKETS)
    case 'manage':
      return hasPermission(userId, Permissions.MANAGE_USERS)
    default:
      return false
  }
}

/**
 * Require authentication and role check (for API endpoints)
 */
export async function requireAuthAndRole(
  allowedRoles: UserRole[],
  userId?: string
): Promise<{ user: any; role: UserRole; tenantId: string | null }> {
  const { getCurrentUser } = await import('@/lib/auth')
  const user = await getCurrentUser()
  
  if (!user) {
    throw new Error('Unauthorized')
  }

  const role = await getUserRole(userId || user.id)
  if (!role) {
    throw new Error('Forbidden: Invalid user role')
  }

  if (!allowedRoles.includes(role)) {
    throw new Error(`Forbidden: Role '${role}' not allowed. Required: ${allowedRoles.join(', ')}`)
  }

  // Get tenant_id if user has one
  const { data: userData } = await adminSupabase
    .from('core_users')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  return {
    user,
    role,
    tenantId: userData?.tenant_id || null,
  }
}

/**
 * Apply role-based filtering to Supabase query
 */
export function applyRoleFilter(
  query: any,
  role: UserRole,
  tenantId: string | null
): any {
  const categoryFilter = getCategoryFilterForRole(role)
  
  if (categoryFilter) {
    // Finance/Marketing can only see specific categories
    query = query.in('category', categoryFilter)
  }

  // If user has tenant_id and is not admin/support, filter by tenant
  if (tenantId && role !== UserRoles.ADMIN && role !== UserRoles.SUPER_ADMIN && 
      role !== UserRoles.SUPPORT && role !== UserRoles.CUSTOMER_SUCCESS) {
    query = query.eq('tenant_id', tenantId)
  }

  return query
}
