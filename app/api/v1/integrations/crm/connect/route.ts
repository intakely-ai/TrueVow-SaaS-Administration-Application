import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/integrations/crm/connect
 * Connect a CRM using API key (non-OAuth providers)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, integration_id, provider_type, api_key, account_id } = body

    if (!tenant_id || !integration_id || !api_key) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, integration_id, api_key' },
        { status: 400 }
      )
    }

    // TODO: Encrypt API key before storing
    const encrypted_key = api_key // Placeholder - implement encryption

    // Get integration catalog entry
    const { data: catalog, error: catalogError } = await adminSupabase
      .from('integration_catalog')
      .select('*')
      .eq('integration_id', integration_id)
      .single()

    if (catalogError || !catalog) {
      return NextResponse.json(
        { error: 'Integration not found' },
        { status: 404 }
      )
    }

    // Store or update connection
    const { error: upsertError } = await adminSupabase
      .from('integration_tenant_connections')
      .upsert({
        tenant_id: tenant_id,
        integration_id: integration_id,
        integration_type: 'crm',
        api_key_encrypted: encrypted_key,
        account_id: account_id || null,
        is_enabled: true,
        connected_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'tenant_id,integration_id',
      })

    if (upsertError) {
      logger.error('Error storing connection:', upsertError)
      return NextResponse.json(
        { error: 'Failed to store connection' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, message: 'Connected successfully' })
  } catch (error: any) {
    logger.error('Error connecting CRM:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

