import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/cron/sla/check-escalations
 * Cron job to check SLA status and escalate tickets
 * Should run every 5 minutes
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Call database function to check escalations
    const { data: escalations, error } = await adminSupabase.rpc('check_and_escalate_tickets')

    if (error) {
      logger.error('Error checking escalations:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Process each escalation
    const escalationResults = []
    for (const escalation of escalations || []) {
      try {
        // Call escalation endpoint
        const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/v1/support/sla/escalate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.INTERNAL_API_KEY || 'internal-key'}`,
          },
          body: JSON.stringify({
            ticket_id: escalation.ticket_id,
            escalation_tier: escalation.escalation_tier,
            escalate_to_type: escalation.escalate_to_type,
            target_user_id: escalation.target_user_id,
            target_team_id: escalation.target_team_id,
          }),
        })

        if (response.ok) {
          escalationResults.push({
            ticket_id: escalation.ticket_id,
            status: 'escalated',
            tier: escalation.escalation_tier,
          })
        } else {
          escalationResults.push({
            ticket_id: escalation.ticket_id,
            status: 'failed',
            error: await response.text(),
          })
        }
      } catch (err: any) {
        logger.error(`Error escalating ticket ${escalation.ticket_id}:`, { err })
        escalationResults.push({
          ticket_id: escalation.ticket_id,
          status: 'error',
          error: err.message,
        })
      }
    }

    return NextResponse.json({
      success: true,
      checked_at: new Date().toISOString(),
      escalations_found: escalations?.length || 0,
      results: escalationResults,
    })
  } catch (error: any) {
    logger.error('Error in SLA check cron:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

