import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * POST /api/v1/support/auto-assign
 * Auto-assign ticket based on rules
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { ticket_id, rule_type } = body

    if (!ticket_id) {
      return NextResponse.json({ error: 'Missing ticket_id' }, { status: 400 })
    }

    // Get ticket
    const { data: ticket, error: ticketError } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, category, priority, tenant_id')
      .eq('ticket_id', ticket_id)
      .is('deleted_at', null)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    let assignedTo: string | null = null

    // Auto-assignment rules
    if (rule_type === 'round_robin') {
      // Round-robin: assign to team member with least open tickets
      const { data: teamMembers } = await adminSupabase
        .from('core_users')
        .select('user_id')
        .in('role', ['support', 'admin', 'super_admin'])
        .is('deleted_at', null)

      if (teamMembers && teamMembers.length > 0) {
        // Get ticket counts per team member
        const ticketCounts = await Promise.all(
          teamMembers.map(async (member) => {
            const { count } = await adminSupabase
              .from('support_tickets')
              .select('*', { count: 'exact', head: true })
              .eq('assigned_to', member.user_id)
              .in('status', ['open', 'in_progress'])
              .is('deleted_at', null)

            return { user_id: member.user_id, count: count || 0 }
          })
        )

        // Assign to team member with least tickets
        const sorted = ticketCounts.sort((a, b) => a.count - b.count)
        assignedTo = sorted[0]?.user_id || null
      }
    } else if (rule_type === 'by_category') {
      // Assign by category: technical → tech support, billing → billing team, etc.
      const categoryMap: Record<string, string[]> = {
        technical: ['support'],
        billing: ['admin'],
        feature_request: ['admin'],
      }

      const roles = categoryMap[ticket.category] || ['support']
      const { data: teamMember } = await adminSupabase
        .from('core_users')
        .select('user_id')
        .in('role', roles)
        .is('deleted_at', null)
        .limit(1)
        .single()

      assignedTo = teamMember?.user_id || null
    } else if (rule_type === 'by_priority') {
      // High priority → senior support, urgent → on-call
      if (ticket.priority === 'urgent' || ticket.priority === 'high') {
        const { data: seniorMember } = await adminSupabase
          .from('core_users')
          .select('user_id')
          .eq('role', 'admin')
          .is('deleted_at', null)
          .limit(1)
          .single()

        assignedTo = seniorMember?.user_id || null
      }
    }

    // Assign ticket
    if (assignedTo) {
      await adminSupabase
        .from('support_tickets')
        .update({
          assigned_to: assignedTo,
          assigned_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('ticket_id', ticket_id)

      // Create notification
      await adminSupabase
        .from('support_notifications')
        .insert({
          user_id: assignedTo,
          ticket_id: ticket_id,
          type: 'assignment',
          message: `You have been assigned ticket ${ticket_id}`,
          is_read: false,
        })
    }

    return NextResponse.json({
      success: true,
      assigned_to: assignedTo,
    })
  } catch (error: any) {
    console.error('Error auto-assigning ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

