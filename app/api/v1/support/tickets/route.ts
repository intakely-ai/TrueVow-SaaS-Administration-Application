import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { getUserRole, getCategoryFilterForRole, hasPermission, Permissions } from '@/lib/rbac'

/**
 * GET /api/v1/support/tickets
 * Get support tickets (from HelpScout or internal)
 * 
 * Role-based access:
 * - Admin, Sales, Customer Success, Support: View all tickets
 * - Finance: Only billing-related tickets
 * - Marketing: Only marketing-related tickets
 * - Management: View all (read-only)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to view inbox
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view inbox' }, { status: 403 })
    }

    // Get user role for filtering
    const userRole = await getUserRole(user.id)
    if (!userRole) {
      return NextResponse.json({ error: 'Forbidden: Invalid user role' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const limit = parseInt(searchParams.get('limit') || '50')

    let query = adminSupabase
      .from('support_tickets')
      .select(`
        *,
        core_tenants (
          firm_name,
          slug
        )
      `)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(limit)

    // Apply role-based category filtering
    const categoryFilter = getCategoryFilterForRole(userRole)
    if (categoryFilter) {
      // Finance/Marketing can only see specific categories
      query = query.in('category', categoryFilter)
    }

    // Apply additional filters
    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (status) {
      query = query.eq('status', status)
    }

    if (priority) {
      query = query.eq('priority', priority)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching support tickets:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ tickets: data || [], count: data?.length || 0 })
  } catch (error: any) {
    console.error('Error fetching support tickets:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/tickets
 * Create a new support ticket
 * 
 * Role-based access:
 * - Admin, Sales, Customer Success, Support: Can create tickets
 * - Finance, Marketing, Management: Cannot create tickets
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to create tickets
    const hasReplyPermission = await hasPermission(user.id, Permissions.REPLY_TO_TICKETS)
    if (!hasReplyPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to create tickets' }, { status: 403 })
    }

    const body = await request.json()
    const { tenant_id, subject, category, priority, description } = body

    if (!tenant_id || !subject || !category || !priority) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, subject, category, priority' },
        { status: 400 }
      )
    }

    // Generate ticket number
    const ticketNumber = `SUP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(3, '0')}`

    // Check for CS territory assignment for auto-assignment
    const { data: territory } = await adminSupabase
      .from('support_cs_territory_assignments')
      .select('cs_manager_id, solutions_engineer_id, cs_rep_id, auto_assign_tickets')
      .eq('tenant_id', tenant_id)
      .eq('is_active', true)
      .single()

    // Determine priority level (P1, P2, P3, P4)
    const priorityLevel = priority === 'urgent' ? 'P1' : priority === 'high' ? 'P2' : priority === 'medium' ? 'P3' : 'P4'

    // Prepare ticket data
    const ticketData: any = {
      tenant_id,
      ticket_number: ticketNumber,
      subject,
      category,
      priority,
      description: description || '',
      status: 'open',
      created_by: user.id,
    }

    // Auto-assign if territory exists and auto-assignment is enabled
    if (territory && territory.auto_assign_tickets) {
      // Assign to CS manager first, then solutions engineer, then CS rep
      ticketData.assigned_to = territory.cs_manager_id || territory.solutions_engineer_id || territory.cs_rep_id || null
    }

    const { data: ticket, error } = await adminSupabase
      .from('support_tickets')
      .insert(ticketData)
      .select()
      .single()

    if (error) {
      console.error('Error creating support ticket:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Initialize SLA tracking
    try {
      // Get SLA policy for this priority
      const { data: policy } = await adminSupabase
        .from('support_sla_policies')
        .select('*')
        .eq('tenant_id', tenant_id)
        .eq('priority_level', priorityLevel)
        .eq('is_active', true)
        .single()

      if (policy) {
        // Calculate first response due time
        const firstResponseDueAt = new Date()
        firstResponseDueAt.setMinutes(firstResponseDueAt.getMinutes() + policy.first_response_sla_minutes)

        // Create SLA tracking
        await adminSupabase
          .from('support_ticket_sla_tracking')
          .insert({
            ticket_id: ticket.ticket_id,
            policy_id: policy.policy_id,
            ticket_created_at: ticket.created_at,
            first_response_due_at: firstResponseDueAt.toISOString(),
            current_priority: priorityLevel,
            sla_status: 'on_track',
          })
      }
    } catch (slaError) {
      console.error('Error initializing SLA:', slaError)
      // Don't fail ticket creation if SLA init fails
    }

    return NextResponse.json({ ticket }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating support ticket:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

