import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/tenants/[tenant_id]/calendar/connections
 * Get all calendar connections for a tenant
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

    const { data: connections, error } = await adminSupabase
      .from('tenant_calendar_connections')
      .select('*')
      .eq('tenant_id', params.tenant_id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      logger.error('Error fetching calendar connections:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Don't return encrypted tokens
    const sanitizedConnections = connections?.map((conn: any) => {
      const { oauth_token_encrypted, refresh_token_encrypted, ...rest } = conn
      return rest
    })

    return NextResponse.json({ connections: sanitizedConnections || [] })
  } catch (error: any) {
    logger.error('Error fetching calendar connections:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/tenants/[tenant_id]/calendar/connections
 * Create a new calendar connection (OAuth flow initiation)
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
    const { provider, account_email, account_name } = body

    if (!provider || !account_email) {
      return NextResponse.json(
        { error: 'provider and account_email are required' },
        { status: 400 }
      )
    }

    // Create connection record (OAuth tokens will be added after OAuth flow completes)
    const { data: connection, error } = await adminSupabase
      .from('tenant_calendar_connections')
      .insert({
        tenant_id: params.tenant_id,
        provider,
        account_email,
        account_name: account_name || null,
        sync_enabled: false,  // Enable after OAuth completes
        sync_direction: 'bidirectional',
        sync_status: 'paused',  // Will be 'active' after OAuth completes
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating calendar connection:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'calendar_connection_created',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: params.tenant_id,
      new_value: { provider, account_email },
    } as any)

    return NextResponse.json({ connection }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating calendar connection:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

