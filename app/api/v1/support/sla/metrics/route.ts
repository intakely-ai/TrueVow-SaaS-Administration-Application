import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/sla/metrics
 * Get SLA metrics and compliance rates
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    // Build query for SLA tracking
    let query = adminSupabase
      .from('support_ticket_sla_tracking')
      .select(`
        *,
        ticket:support_tickets!inner (
          ticket_id,
          ticket_number,
          subject,
          status,
          tenant_id
        )
      `)
      .neq('sla_status', 'resolved')

    if (tenantId) {
      query = query.eq('ticket.tenant_id', tenantId)
    }

    if (startDate) {
      query = query.gte('ticket_created_at', startDate)
    }

    if (endDate) {
      query = query.lte('ticket_created_at', endDate)
    }

    const { data: trackingRecords, error } = await query

    if (error) {
      logger.error('Error fetching SLA metrics:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Calculate metrics
    const totalTickets = trackingRecords?.length || 0
    const onTrack = trackingRecords?.filter(t => t.sla_status === 'on_track').length || 0
    const atRisk = trackingRecords?.filter(t => t.sla_status === 'at_risk').length || 0
    const breached = trackingRecords?.filter(t => t.sla_status === 'breached').length || 0

    // Calculate average response time
    const respondedTickets = trackingRecords?.filter(t => t.first_response_at) || []
    let avgResponseTime = 0
    if (respondedTickets.length > 0) {
      const totalResponseTime = respondedTickets.reduce((sum, t) => {
        const created = new Date(t.ticket_created_at).getTime()
        const responded = new Date(t.first_response_at).getTime()
        return sum + (responded - created) / 1000 / 60 // minutes
      }, 0)
      avgResponseTime = Math.round(totalResponseTime / respondedTickets.length)
    }

    // Calculate SLA compliance rate
    const compliantTickets = trackingRecords?.filter(t => 
      t.first_response_at && 
      new Date(t.first_response_at) <= new Date(t.first_response_due_at)
    ).length || 0
    const slaComplianceRate = totalTickets > 0 ? Math.round((compliantTickets / totalTickets) * 100) : 0

    // Count escalated tickets
    const escalatedTickets = trackingRecords?.filter(t => t.current_escalation_tier > 0).length || 0

    return NextResponse.json({
      metrics: {
        total_tickets: totalTickets,
        on_track: onTrack,
        at_risk: atRisk,
        breached: breached,
        avg_response_time_minutes: avgResponseTime,
        sla_compliance_rate: slaComplianceRate,
        escalated_tickets: escalatedTickets,
      },
    })
  } catch (error: any) {
    logger.error('Error fetching SLA metrics:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
