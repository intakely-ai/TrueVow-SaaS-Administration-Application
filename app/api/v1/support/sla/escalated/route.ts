import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/sla/escalated
 * Get escalated tickets
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view tickets' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const minTier = parseInt(searchParams.get('min_tier') || '1')

    // Get escalated tickets
    let trackingQuery = adminSupabase
      .from('support_ticket_sla_tracking')
      .select(`
        *,
        ticket:support_tickets!inner (
          ticket_id,
          ticket_number,
          subject,
          priority,
          status,
          assigned_to,
          tenant_id,
          created_at,
          assigned_to_user:assigned_to (
            first_name,
            last_name,
            email
          )
        )
      `)
      .gte('current_escalation_tier', minTier)
      .neq('sla_status', 'resolved')
      .order('current_escalation_tier', { ascending: false })
      .order('ticket.created_at', { ascending: true })
      .limit(50)

    if (tenantId) {
      trackingQuery = trackingQuery.eq('ticket.tenant_id', tenantId)
    }

    const { data: trackingRecords, error } = await trackingQuery

    if (error) {
      logger.error('Error fetching escalated tickets:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Format tickets
    const tickets = (trackingRecords || []).map((t: any) => {
      const ticket = t.ticket
      const created = new Date(ticket.created_at).getTime()
      const now = Date.now()
      const timeElapsedMinutes = Math.round((now - created) / 1000 / 60)

      return {
        ticket_id: ticket.ticket_id,
        ticket_number: ticket.ticket_number,
        subject: ticket.subject,
        priority: ticket.priority,
        escalation_tier: t.current_escalation_tier,
        time_elapsed_minutes: timeElapsedMinutes,
        assigned_to: ticket.assigned_to,
        assigned_to_name: ticket.assigned_to_user
          ? `${ticket.assigned_to_user.first_name} ${ticket.assigned_to_user.last_name}`
          : null,
      }
    })

    return NextResponse.json({ tickets })
  } catch (error: any) {
    logger.error('Error fetching escalated tickets:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

