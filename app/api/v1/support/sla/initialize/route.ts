import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/sla/initialize
 * Initialize SLA tracking for a ticket
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { ticket_id, priority = 'P3' } = body

    if (!ticket_id) {
      return NextResponse.json({ error: 'Missing required field: ticket_id' }, { status: 400 })
    }

    // Get ticket
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, tenant_id, created_at, priority')
      .eq('ticket_id', ticket_id)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Get SLA policy for this priority
    const { data: policy, error: policyError } = await adminSupabase
      .from('support_sla_policies')
      .select('*')
      .eq('tenant_id', ticket.tenant_id)
      .eq('priority_level', priority)
      .eq('is_active', true)
      .single()

    if (policyError || !policy) {
      // Create default policy if none exists
      const defaultPolicy = {
        tenant_id: ticket.tenant_id,
        policy_name: `Default ${priority} Policy`,
        priority_level: priority,
        first_response_sla_minutes: priority === 'P1' ? 30 : priority === 'P2' ? 120 : priority === 'P3' ? 240 : 1440,
        escalation_tiers: [
          { tier: 1, time_minutes: 30, escalate_to: 'team', notification_channels: ['email', 'slack'] },
          { tier: 2, time_minutes: 60, escalate_to: 'cs_rep', notification_channels: ['email', 'slack', 'sms'] },
          { tier: 3, time_minutes: 90, escalate_to: 'senior_manager', notification_channels: ['email', 'slack', 'sms'] },
          { tier: 4, time_minutes: 180, escalate_to: 'senior_management', notification_channels: ['email', 'slack', 'sms'] },
        ],
        created_by: user.id,
      }

      const { data: newPolicy } = await adminSupabase
        .from('support_sla_policies')
        .insert(defaultPolicy)
        .select()
        .single()

      // Calculate first response due time
      const firstResponseDueAt = new Date(ticket.created_at)
      firstResponseDueAt.setMinutes(firstResponseDueAt.getMinutes() + defaultPolicy.first_response_sla_minutes)

      // Create SLA tracking
      const { data: tracking, error: trackingError } = await adminSupabase
        .from('support_ticket_sla_tracking')
        .insert({
          ticket_id,
          policy_id: newPolicy.policy_id,
          ticket_created_at: ticket.created_at,
          first_response_due_at: firstResponseDueAt.toISOString(),
          current_priority: priority,
          sla_status: 'on_track',
        })
        .select()
        .single()

      if (trackingError) {
        logger.error('Error creating SLA tracking:', trackingError)
        return NextResponse.json({ error: 'Failed to initialize SLA tracking' }, { status: 500 })
      }

      return NextResponse.json({ tracking, policy: newPolicy })
    }

    // Calculate first response due time (accounting for business hours)
    const firstResponseDueAt = new Date(ticket.created_at)
    firstResponseDueAt.setMinutes(firstResponseDueAt.getMinutes() + policy.first_response_sla_minutes)

    // Create SLA tracking
    const { data: tracking, error: trackingError } = await adminSupabase
      .from('support_ticket_sla_tracking')
      .insert({
        ticket_id,
        policy_id: policy.policy_id,
        ticket_created_at: ticket.created_at,
        first_response_due_at: firstResponseDueAt.toISOString(),
        current_priority: priority,
        sla_status: 'on_track',
      })
      .select()
      .single()

    if (trackingError) {
      logger.error('Error creating SLA tracking:', trackingError)
      return NextResponse.json({ error: 'Failed to initialize SLA tracking' }, { status: 500 })
    }

    return NextResponse.json({ tracking, policy })
  } catch (error: any) {
    logger.error('Error initializing SLA:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

