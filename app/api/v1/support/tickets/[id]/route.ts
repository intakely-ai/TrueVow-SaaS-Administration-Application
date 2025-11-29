import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { requireAuthAndRole, applyRoleFilter, hasPermission, Permissions, UserRoles } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/tickets/[id]
 * Get a single ticket with details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to view inbox
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view inbox' }, { status: 403 })
    }

    const { getUserRole, applyRoleFilter } = await import('@/lib/rbac')
    const role = await getUserRole(user.id)
    if (!role) {
      return NextResponse.json({ error: 'Forbidden: Invalid user role' }, { status: 403 })
    }

    // Get tenant_id
    const { data: userData } = await adminSupabase
      .from('core_users')
      .select('tenant_id')
      .eq('id', user.id)
      .single()
    const tenantId = userData?.tenant_id || null

    const ticketId = params.id

    let query = adminSupabase
      .from('support_tickets')
      .select(`
        *,
        core_tenants (
          firm_name,
          slug
        ),
        assigned_to_user:core_users!assigned_to (
          user_id,
          first_name,
          last_name,
          email
        )
      `)
      .eq('ticket_id', ticketId)
      .is('deleted_at', null)

    // Apply role-based filtering
    query = applyRoleFilter(query, role, tenantId)

    const { data: ticket, error } = await query.single()

    if (error) {
      logger.error('Error fetching ticket:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    return NextResponse.json({ ticket })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (error.message.includes('Forbidden')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    logger.error('Error fetching ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/support/tickets/[id]
 * Update a ticket
 * 
 * Role-based access:
 * - Admin, Support, Customer Success: Can update tickets
 * - Others: Cannot update tickets
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { getUserRole, hasPermission, Permissions } = await import('@/lib/rbac')
    const role = await getUserRole(user.id)
    if (!role) {
      return NextResponse.json({ error: 'Forbidden: Invalid user role' }, { status: 403 })
    }

    // Check if user can update tickets (admin, support, customer_success)
    const allowedRoles = [UserRoles.ADMIN, UserRoles.SUPER_ADMIN, UserRoles.SUPPORT, UserRoles.CUSTOMER_SUCCESS]
    if (!allowedRoles.includes(role)) {
      return NextResponse.json({ error: 'Forbidden: No permission to update tickets' }, { status: 403 })
    }

    const ticketId = params.id
    const body = await request.json()
    const { status, priority, assigned_to, category } = body

    // Check permissions for specific updates
    if (status) {
      const canClose = await hasPermission(user.id, Permissions.CLOSE_TICKETS)
      if (!canClose && status === 'closed') {
        return NextResponse.json({ error: 'Forbidden: Cannot close tickets' }, { status: 403 })
      }
    }

    if (priority && role !== UserRoles.ADMIN && role !== UserRoles.SUPER_ADMIN && role !== UserRoles.SUPPORT) {
      return NextResponse.json({ error: 'Forbidden: Cannot update ticket priority' }, { status: 403 })
    }

    if (assigned_to !== undefined) {
      const canAssign = await hasPermission(user.id, Permissions.ASSIGN_TICKETS)
      if (!canAssign) {
        return NextResponse.json({ error: 'Forbidden: Cannot assign tickets' }, { status: 403 })
      }
    }

    const updates: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (status) updates.status = status
    if (priority) updates.priority = priority
    if (assigned_to !== undefined) {
      updates.assigned_to = assigned_to || null
      updates.assigned_at = assigned_to ? new Date().toISOString() : null
    }
    if (category) updates.category = category

    const { data: ticket, error } = await adminSupabase
      .from('support_tickets')
      .update(updates)
      .eq('ticket_id', ticketId)
      .select()
      .single()

    if (error) {
      logger.error('Error updating ticket:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    return NextResponse.json({ ticket })
  } catch (error: any) {
    logger.error('Error updating ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

