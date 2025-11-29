import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/tenants/[tenant_id]/calendar/assignments
 * Get all calendar assignments for a tenant
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: assignments, error } = await adminSupabase
      .from('tenant_calendar_assignments')
      .select(`
        *,
        tenant_calendar_connections!inner(provider, account_email, account_name)
      `)
      .eq('tenant_id', params.tenant_id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      logger.error('Error fetching calendar assignments:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ assignments: assignments || [] })
  } catch (error: any) {
    logger.error('Error fetching calendar assignments:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/tenants/[tenant_id]/calendar/assignments
 * Create a new calendar assignment
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { connection_id, tenant_user_id, calendar_id, calendar_name, is_primary } = body

    if (!connection_id || !tenant_user_id) {
      return NextResponse.json(
        { error: 'connection_id and tenant_user_id are required' },
        { status: 400 }
      )
    }

    // If this is set as primary, unset other primary assignments for this user
    if (is_primary) {
      await adminSupabase
        .from('tenant_calendar_assignments')
        .update({ is_primary: false })
        .eq('tenant_id', params.tenant_id)
        .eq('tenant_user_id', tenant_user_id)
        .is('deleted_at', null)
    }

    const { data: assignment, error } = await adminSupabase
      .from('tenant_calendar_assignments')
      .insert({
        tenant_id: params.tenant_id,
        connection_id,
        tenant_user_id,
        calendar_id: calendar_id || null,
        calendar_name: calendar_name || null,
        is_primary: is_primary || false,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating calendar assignment:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'calendar_assignment_created',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      new_value: { connection_id, tenant_user_id, is_primary },
    } as any)

    return NextResponse.json({ assignment }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating calendar assignment:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

