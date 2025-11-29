import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// POST /api/v1/support/tickets/[id]/escalate - Escalate ticket
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const {
      escalate_to_user_id,
      escalate_to_team,
      escalation_reason,
      escalation_rule_id,
      escalate_priority,
    } = body

    if (!escalate_to_user_id && !escalate_to_team) {
      return NextResponse.json(
        { error: 'escalate_to_user_id or escalate_to_team is required' },
        { status: 400 }
      )
    }

    // Get current ticket
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, assigned_to, priority')
      .eq('ticket_id', params.id)
      .single()

    if (ticketError) throw ticketError

    // Create escalation record
    const { data: escalation, error: escalationError } = await adminSupabase
      .from('support_escalation_history')
      .insert({
        ticket_id: params.id,
        escalated_from_user_id: ticket.assigned_to,
        escalated_to_user_id: escalate_to_user_id || null,
        escalated_to_team: escalate_to_team || null,
        escalation_reason: escalation_reason || 'Manual escalation',
        escalation_rule_id: escalation_rule_id || null,
        escalation_status: 'pending',
      })
      .select()
      .single()

    if (escalationError) throw escalationError

    // Update ticket
    const updates: any = {
      priority: escalate_priority || ticket.priority,
    }

    if (escalate_to_user_id) {
      updates.assigned_to = escalate_to_user_id
    }

    const { error: updateError } = await adminSupabase
      .from('support_tickets')
      .update(updates)
      .eq('ticket_id', params.id)

    if (updateError) throw updateError

    // Add escalated user as participant if not already
    if (escalate_to_user_id) {
      const { data: existingParticipant } = await adminSupabase
        .from('support_conversation_participants')
        .select('participant_id')
        .eq('ticket_id', params.id)
        .eq('user_id', escalate_to_user_id)
        .eq('is_active', true)
        .single()

      if (!existingParticipant) {
        await adminSupabase
          .from('support_conversation_participants')
          .insert({
            ticket_id: params.id,
            user_id: escalate_to_user_id,
            role: 'owner',
            notify_on_new_message: true,
            notify_on_status_change: true,
            notify_on_escalation: true,
          })
      }
    }

    return NextResponse.json({ escalation }, { status: 201 })
  } catch (error: any) {
    logger.error('Error escalating ticket:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

