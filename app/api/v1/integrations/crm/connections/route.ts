import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/integrations/crm/connections
 * Get all CRM connections for a tenant
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const tenant_id = searchParams.get('tenant_id')

    if (!tenant_id) {
      return NextResponse.json(
        { error: 'Missing tenant_id' },
        { status: 400 }
      )
    }

    // Get all CRM connections for tenant
    const { data: connections, error } = await adminSupabase
      .from('integration_tenant_connections')
      .select(`
        *,
        integration_catalog (
          integration_name,
          provider_type
        )
      `)
      .eq('tenant_id', tenant_id)
      .eq('integration_type', 'crm')
      .eq('is_enabled', true)
      .is('deleted_at', null)

    if (error) {
      logger.error('Error fetching connections:', error)
      return NextResponse.json(
        { error: 'Failed to fetch connections' },
        { status: 500 }
      )
    }

    // Transform to response format
    const formattedConnections = (connections || []).map((conn: any) => ({
      integration_id: conn.integration_id,
      tenant_id: conn.tenant_id,
      integration_name: conn.integration_catalog?.integration_name || 'Unknown',
      provider_type: conn.integration_catalog?.provider_type || 'unknown',
      is_enabled: conn.is_enabled,
      last_sync_at: conn.last_sync_at,
      sync_status: conn.sync_status || 'active',
      connected_at: conn.connected_at,
    }))

    return NextResponse.json({ connections: formattedConnections })
  } catch (error: any) {
    logger.error('Error fetching CRM connections:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

