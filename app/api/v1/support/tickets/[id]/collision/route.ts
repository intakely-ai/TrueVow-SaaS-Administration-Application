import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/tickets/[id]/collision
 * Register that a user is viewing/typing/editing a ticket
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const ticketId = params.id
    const body = await request.json()
    const { activity_type } = body

    if (!activity_type || !['viewing', 'typing', 'editing'].includes(activity_type)) {
      return NextResponse.json({ error: 'Invalid activity_type' }, { status: 400 })
    }

    // Clean up expired collisions first
    await adminSupabase
      .from('support_ticket_collisions')
      .delete()
      .lt('expires_at', new Date().toISOString())

    // Upsert collision record
    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + 5) // 5 minutes from now

    const { data: collision, error } = await adminSupabase
      .from('support_ticket_collisions')
      .upsert({
        ticket_id: ticketId,
        user_id: user.id,
        activity_type,
        last_activity_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
        user_agent: request.headers.get('user-agent') || null,
        ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
      }, {
        onConflict: 'ticket_id,user_id',
      })
      .select()
      .single()

    if (error) {
      logger.error('Error registering collision:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Get all active users on this ticket
    const { data: activeUsers } = await adminSupabase
      .from('support_ticket_collisions')
      .select(`
        user_id,
        activity_type,
        last_activity_at,
        system_admin_users!inner (
          admin_id,
          first_name,
          last_name,
          email
        )
      `)
      .eq('ticket_id', ticketId)
      .gt('expires_at', new Date().toISOString())
      .neq('user_id', user.id) // Exclude current user

    return NextResponse.json({
      collision,
      active_users: (activeUsers || []).map((u: any) => ({
        user_id: u.user_id,
        activity_type: u.activity_type,
        last_activity_at: u.last_activity_at,
        name: `${u.system_admin_users.first_name || ''} ${u.system_admin_users.last_name || ''}`.trim() || u.system_admin_users.email,
        email: u.system_admin_users.email,
      })),
    })
  } catch (error: any) {
    logger.error('Error registering collision:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/support/tickets/[id]/collision
 * Remove collision record (user stopped viewing/typing)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const ticketId = params.id

    const { error } = await adminSupabase
      .from('support_ticket_collisions')
      .delete()
      .eq('ticket_id', ticketId)
      .eq('user_id', user.id)

    if (error) {
      logger.error('Error removing collision:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error removing collision:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/support/tickets/[id]/collision
 * Get active users on a ticket
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const ticketId = params.id

    // Clean up expired collisions
    await adminSupabase
      .from('support_ticket_collisions')
      .delete()
      .lt('expires_at', new Date().toISOString())

    // Get all active users
    const { data: activeUsers, error } = await adminSupabase
      .from('support_ticket_collisions')
      .select(`
        user_id,
        activity_type,
        last_activity_at,
        system_admin_users!inner (
          admin_id,
          first_name,
          last_name,
          email
        )
      `)
      .eq('ticket_id', ticketId)
      .gt('expires_at', new Date().toISOString())

    if (error) {
      logger.error('Error fetching collisions:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      active_users: (activeUsers || []).map((u: any) => ({
        user_id: u.user_id,
        activity_type: u.activity_type,
        last_activity_at: u.last_activity_at,
        name: `${u.system_admin_users.first_name || ''} ${u.system_admin_users.last_name || ''}`.trim() || u.system_admin_users.email,
        email: u.system_admin_users.email,
      })),
    })
  } catch (error: any) {
    logger.error('Error fetching collisions:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

