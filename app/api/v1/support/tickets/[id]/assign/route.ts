import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/tickets/[id]/assign
 * Assign a ticket to a team member
 * 
 * Role-based access:
 * - Admin, Customer Success, Support: Can assign tickets
 * - Sales, Finance, Marketing, Management: Cannot assign tickets
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to assign tickets
    const hasAssignPermission = await hasPermission(user.id, Permissions.ASSIGN_TICKETS)
    if (!hasAssignPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to assign tickets' }, { status: 403 })
    }

    const ticketId = params.id
    const body = await request.json()
    const { assigned_to } = body

    const updates: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (assigned_to) {
      updates.assigned_to = assigned_to
      updates.assigned_at = new Date().toISOString()
    } else {
      updates.assigned_to = null
      updates.assigned_at = null
    }

    const { data: ticket, error } = await adminSupabase
      .from('support_tickets')
      .update(updates)
      .eq('ticket_id', ticketId)
      .select(`
        *,
        assigned_to_user:core_users!assigned_to (
          user_id,
          first_name,
          last_name,
          email
        )
      `)
      .single()

    if (error) {
      logger.error('Error assigning ticket:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // TODO: Send notification to assigned user
    if (assigned_to) {
      // await sendNotification(assigned_to, 'You have been assigned a new ticket')
    }

    return NextResponse.json({ 
      ticket,
      assigned_to: ticket.assigned_to,
      assigned_to_name: ticket.assigned_to_user 
        ? `${ticket.assigned_to_user.first_name} ${ticket.assigned_to_user.last_name}`.trim()
        : null,
    })
  } catch (error: any) {
    logger.error('Error assigning ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

