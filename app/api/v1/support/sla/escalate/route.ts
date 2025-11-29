import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { sendEmail } from '@/lib/email/sender'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/sla/escalate
 * Escalate a ticket based on SLA breach
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { ticket_id, escalation_tier, escalate_to_type, target_user_id, target_team_id } = body

    if (!ticket_id || !escalation_tier) {
      return NextResponse.json({ error: 'Missing required fields: ticket_id, escalation_tier' }, { status: 400 })
    }

    // Get ticket and SLA tracking
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select(`
        *,
        core_tenants!inner (
          tenant_id,
          firm_name
        )
      `)
      .eq('ticket_id', ticket_id)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    const { data: tracking, error: trackingError } = await adminSupabase
      .from('support_ticket_sla_tracking')
      .select('*')
      .eq('ticket_id', ticket_id)
      .single()

    if (trackingError || !tracking) {
      return NextResponse.json({ error: 'SLA tracking not found' }, { status: 404 })
    }

    // Get escalation rule
    const { data: escalationRule, error: ruleError } = await adminSupabase
      .from('support_escalation_rules')
      .select('*')
      .eq('tenant_id', ticket.tenant_id)
      .eq('escalation_tier', escalation_tier)
      .eq('is_active', true)
      .single()

    // Determine escalation target
    let escalateToUserId: string | null = null
    let escalateToTeamId: string | null = null
    let escalateToRole: string | null = null

    switch (escalate_to_type) {
      case 'assigned_team':
        escalateToTeamId = ticket.assigned_team_id || null
        break
      case 'cs_rep_on_duty':
        // Find CS rep on duty
        const { data: onDutyRep } = await adminSupabase
          .from('support_on_duty_schedule')
          .select('user_id')
          .eq('is_available', true)
          .eq('is_on_duty', true)
          .eq('schedule_date', new Date().toISOString().split('T')[0])
          .order('active_tickets_count', { ascending: true })
          .limit(1)
          .single()
        escalateToUserId = onDutyRep?.user_id || null
        break
      case 'senior_manager':
        escalateToRole = 'customer_success_manager'
        // Find senior manager
        const { data: seniorManager } = await adminSupabase
          .from('system_admin_users')
          .select('admin_id')
          .eq('role', 'customer_success_manager')
          .limit(1)
          .single()
        escalateToUserId = seniorManager?.admin_id || null
        break
      case 'senior_management':
        escalateToRole = 'management'
        const { data: management } = await adminSupabase
          .from('system_admin_users')
          .select('admin_id')
          .eq('role', 'management')
          .limit(1)
          .single()
        escalateToUserId = management?.admin_id || null
        break
      case 'specific_user':
        escalateToUserId = target_user_id
        break
      case 'specific_team':
        escalateToTeamId = target_team_id
        break
    }

    // Get CS territory assignment for this tenant
    if (!escalateToUserId && !escalateToTeamId) {
      const { data: territory } = await adminSupabase
        .from('support_cs_territory_assignments')
        .select('cs_manager_id, solutions_engineer_id, cs_rep_id')
        .eq('tenant_id', ticket.tenant_id)
        .eq('is_active', true)
        .single()

      if (territory) {
        // Escalate to CS manager first, then solutions engineer, then CS rep
        escalateToUserId = territory.cs_manager_id || territory.solutions_engineer_id || territory.cs_rep_id || null
      }
    }

    // Update ticket assignment
    const updateData: any = {
      priority: escalation_tier === 1 ? 'urgent' : escalation_tier === 2 ? 'high' : 'medium',
      updated_at: new Date().toISOString(),
    }

    if (escalateToUserId) {
      updateData.assigned_to = escalateToUserId
    }
    if (escalateToTeamId) {
      updateData.assigned_team_id = escalateToTeamId
    }

    await adminSupabase
      .from('support_tickets')
      .update(updateData)
      .eq('ticket_id', ticket_id)

    // Update SLA tracking
    const escalationEntry = {
      tier: escalation_tier,
      escalated_at: new Date().toISOString(),
      escalated_to: escalate_to_type,
      reason: `No response within SLA - Tier ${escalation_tier} escalation`,
      notified_users: escalateToUserId ? [escalateToUserId] : [],
    }

    const escalationHistory = [...(tracking.escalation_history || []), escalationEntry]

    await adminSupabase
      .from('support_ticket_sla_tracking')
      .update({
        current_escalation_tier: escalation_tier,
        escalation_history: escalationHistory,
        sla_status: escalation_tier >= 2 ? 'breached' : 'at_risk',
      })
      .eq('tracking_id', tracking.tracking_id)

    // Send notifications
    const notificationChannels = escalationRule?.notification_channels || ['email']
    const notificationMessage = escalationRule?.notification_template || 
      `Ticket #${ticket.ticket_number} has been escalated to Tier ${escalation_tier}. Please respond within 30 minutes.`

    if (notificationChannels.includes('email') && escalateToUserId) {
      const { data: user } = await adminSupabase
        .from('system_admin_users')
        .select('email, first_name')
        .eq('admin_id', escalateToUserId)
        .single()

      if (user?.email) {
        await sendEmail({
          to: user.email,
          subject: `🚨 Escalated: Ticket #${ticket.ticket_number} - ${ticket.subject}`,
          html: `
            <h2>Ticket Escalation - Tier ${escalation_tier}</h2>
            <p>Ticket #${ticket.ticket_number} has been escalated and assigned to you.</p>
            <p><strong>Subject:</strong> ${ticket.subject}</p>
            <p><strong>Customer:</strong> ${ticket.customer_email}</p>
            <p><strong>Reason:</strong> ${escalationEntry.reason}</p>
            <p><strong>Action Required:</strong> Please respond within 30 minutes.</p>
            <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/customer-support/inbox/${ticket_id}">View Ticket</a></p>
          `,
          from: process.env.SUPPORT_EMAIL || 'support@truevow.com',
        }).catch(console.error)
      }
    }

    return NextResponse.json({
      success: true,
      escalation_tier,
      escalated_to: escalate_to_type,
      assigned_to: escalateToUserId,
      assigned_team: escalateToTeamId,
    })
  } catch (error: any) {
    logger.error('Error escalating ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

