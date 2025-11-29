import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/cron/support/sla-check
 * Cron job to check SLA status and send alerts for at-risk/breached tickets
 * 
 * This should be called periodically (e.g., every 5 minutes) to monitor SLA compliance
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret (if configured)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get all open/in-progress tickets
    const { data: tickets, error } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, created_at, priority, status, assigned_to, ticket_number')
      .in('status', ['open', 'in_progress'])
      .is('deleted_at', null)

    if (error) {
      logger.error('Error fetching tickets for SLA check:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const alerts: any[] = []

    for (const ticket of tickets || []) {
      const slaTargets = {
        urgent: { response: 15, resolution: 240 }, // 15 min response, 4 hour resolution
        high: { response: 60, resolution: 1440 }, // 1 hour response, 24 hour resolution
        medium: { response: 240, resolution: 2880 }, // 4 hour response, 48 hour resolution
        low: { response: 1440, resolution: 7200 }, // 24 hour response, 5 day resolution
      }

      const target = slaTargets[ticket.priority as keyof typeof slaTargets] || slaTargets.medium
      const now = new Date()
      const createdAt = new Date(ticket.created_at)
      const minutesSinceCreation = Math.floor((now.getTime() - createdAt.getTime()) / 60000)

      // Check if first response has been sent
      const { data: firstResponse } = await adminSupabase
        .from('support_messages')
        .select('created_at, is_internal')
        .eq('ticket_id', ticket.ticket_id)
        .eq('is_internal', false)
        .order('created_at', { ascending: true })
        .limit(1)
        .single()

      const responseTime = firstResponse
        ? Math.floor((new Date(firstResponse.created_at).getTime() - createdAt.getTime()) / 60000)
        : minutesSinceCreation

      // Check if response time is at risk or breached
      if (!firstResponse && minutesSinceCreation > target.response * 0.8) {
        // At risk: 80% of target time elapsed
        const status = minutesSinceCreation > target.response ? 'breached' : 'at_risk'

        // Check if we already sent an alert recently (avoid spam)
        const { data: recentAlert } = await adminSupabase
          .from('support_notifications')
          .select('notification_id')
          .eq('ticket_id', ticket.ticket_id)
          .eq('notification_type', 'sla_alert')
          .gte('created_at', new Date(Date.now() - 30 * 60 * 1000).toISOString()) // Last 30 minutes
          .limit(1)
          .single()

        if (!recentAlert) {
          // Create alert notification
          if (ticket.assigned_to) {
            await adminSupabase.from('support_notifications').insert({
              user_id: ticket.assigned_to,
              ticket_id: ticket.ticket_id,
              notification_type: 'sla_alert',
              message: `SLA ${status === 'breached' ? 'BREACHED' : 'AT RISK'}: Ticket ${ticket.ticket_number} needs a response. ${minutesSinceCreation} minutes elapsed (target: ${target.response} minutes)`,
              is_read: false,
            })
          } else {
            // If unassigned, notify all support team members
            const { data: supportTeam } = await adminSupabase
              .from('core_users')
              .select('user_id')
              .in('role', ['support', 'admin', 'super_admin'])
              .is('deleted_at', null)

            if (supportTeam && supportTeam.length > 0) {
              await adminSupabase.from('support_notifications').insert(
                supportTeam.map((member) => ({
                  user_id: member.user_id,
                  ticket_id: ticket.ticket_id,
                  notification_type: 'sla_alert',
                  message: `SLA ${status === 'breached' ? 'BREACHED' : 'AT RISK'}: Unassigned ticket ${ticket.ticket_number} needs attention. ${minutesSinceCreation} minutes elapsed (target: ${target.response} minutes)`,
                  is_read: false,
                }))
              )
            }
          }

          alerts.push({
            ticket_id: ticket.ticket_id,
            ticket_number: ticket.ticket_number,
            status,
            minutes_since_creation: minutesSinceCreation,
            target_minutes: target.response,
            assigned_to: ticket.assigned_to || 'unassigned',
          })
        }
      }
    }

    return NextResponse.json({
      success: true,
      checked_at: new Date().toISOString(),
      tickets_checked: tickets?.length || 0,
      alerts_sent: alerts.length,
      alerts,
    })
  } catch (error: any) {
    logger.error('Error checking SLA:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

