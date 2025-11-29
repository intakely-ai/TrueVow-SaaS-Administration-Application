import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/tenants/[tenant_id]/calendar/connections/[connection_id]
 * Get a specific calendar connection
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { tenant_id: string; connection_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: connection, error } = await adminSupabase
      .from('tenant_calendar_connections')
      .select('*')
      .eq('connection_id', params.connection_id)
      .eq('tenant_id', params.tenant_id)
      .is('deleted_at', null)
      .single()

    if (error || !connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    // Don't return encrypted tokens
    const { oauth_token_encrypted, refresh_token_encrypted, ...sanitized } = connection

    return NextResponse.json({ connection: sanitized })
  } catch (error: any) {
    logger.error('Error fetching calendar connection:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/tenants/[tenant_id]/calendar/connections/[connection_id]
 * Update a calendar connection
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { tenant_id: string; connection_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      sync_enabled,
      sync_direction,
      sync_status,
      calendar_id,
      calendar_name,
      error_message,
    } = body

    // Get current connection for audit log
    const { data: currentConnection } = await adminSupabase
      .from('tenant_calendar_connections')
      .select('*')
      .eq('connection_id', params.connection_id)
      .single()

    if (!currentConnection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (sync_enabled !== undefined) updateData.sync_enabled = sync_enabled
    if (sync_direction !== undefined) updateData.sync_direction = sync_direction
    if (sync_status !== undefined) updateData.sync_status = sync_status
    if (calendar_id !== undefined) updateData.calendar_id = calendar_id
    if (calendar_name !== undefined) updateData.calendar_name = calendar_name
    if (error_message !== undefined) updateData.error_message = error_message
    if (sync_enabled === true && !currentConnection.last_sync_at) {
      updateData.last_sync_at = new Date().toISOString()
    }

    const { data: connection, error } = await adminSupabase
      .from('tenant_calendar_connections')
      .update(updateData)
      .eq('connection_id', params.connection_id)
      .select()
      .single()

    if (error) {
      logger.error('Error updating calendar connection:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'calendar_connection_updated',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      old_value: currentConnection,
      new_value: connection,
    } as any)

    const { oauth_token_encrypted, refresh_token_encrypted, ...sanitized } = connection

    return NextResponse.json({ connection: sanitized })
  } catch (error: any) {
    logger.error('Error updating calendar connection:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/tenants/[tenant_id]/calendar/connections/[connection_id]
 * Delete (disconnect) a calendar connection
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { tenant_id: string; connection_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Soft delete
    const { error } = await adminSupabase
      .from('tenant_calendar_connections')
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('connection_id', params.connection_id)
      .eq('tenant_id', params.tenant_id)

    if (error) {
      logger.error('Error deleting calendar connection:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'calendar_connection_deleted',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      target_id_secondary: params.connection_id,
    } as any)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error deleting calendar connection:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

