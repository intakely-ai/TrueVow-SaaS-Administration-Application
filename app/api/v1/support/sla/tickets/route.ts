import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/sla/tickets
 * Get tickets with SLA status
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') // 'on_track', 'at_risk', 'breached'
    const tenantId = searchParams.get('tenant_id')
    const limit = parseInt(searchParams.get('limit') || '50')

    let query = adminSupabase
      .from('support_ticket_sla_tracking')
      .select(`
        *,
        ticket:support_tickets!inner (
          ticket_id,
          ticket_number,
          subject,
          status,
          priority,
          tenant_id,
          customer_email
        )
      `)
      .order('first_response_due_at', { ascending: true })
      .limit(limit)

    if (status) {
      query = query.eq('sla_status', status)
    }

    if (tenantId) {
      query = query.eq('ticket.tenant_id', tenantId)
    }

    const { data: tickets, error } = await query

    if (error) {
      logger.error('Error fetching SLA tickets:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Format response
    const formattedTickets = (tickets || []).map((t: any) => ({
      ticket_id: t.ticket.ticket_id,
      ticket_number: t.ticket.ticket_number,
      subject: t.ticket.subject,
      status: t.ticket.status,
      priority: t.ticket.priority,
      sla_status: t.sla_status,
      current_escalation_tier: t.current_escalation_tier,
      first_response_due_at: t.first_response_due_at,
      first_response_at: t.first_response_at,
      ticket_created_at: t.ticket_created_at,
    }))

    return NextResponse.json({ tickets: formattedTickets })
  } catch (error: any) {
    logger.error('Error fetching SLA tickets:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

