import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/integrations/crm
 * List CRM integrations for a tenant
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')

    if (!tenantId) {
      return NextResponse.json({ error: 'Missing required parameter: tenant_id' }, { status: 400 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view integrations' }, { status: 403 })
    }

    const { data: integrations, error } = await adminSupabase
      .from('integration_tenant_connections')
      .select(`
        *,
        integration_catalog (
          integration_name,
          integration_code,
          provider_type,
          api_config
        )
      `)
      .eq('tenant_id', tenantId)
      .eq('integration_type', 'crm')
      .is('deleted_at', null)

    if (error) {
      console.error('Error fetching CRM integrations:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ integrations: integrations || [] })
  } catch (error: any) {
    console.error('Error fetching CRM integrations:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/integrations/crm
 * Create/configure CRM integration for a tenant
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to manage integrations' }, { status: 403 })
    }

    const body = await request.json()
    const { tenant_id, provider_type, api_key, api_secret, configuration } = body

    if (!tenant_id || !provider_type) {
      return NextResponse.json({ error: 'Missing required fields: tenant_id, provider_type' }, { status: 400 })
    }

    // Get integration catalog entry
    const { data: catalogEntry } = await adminSupabase
      .from('integration_catalog')
      .select('integration_id')
      .eq('integration_code', provider_type)
      .eq('is_active', true)
      .single()

    if (!catalogEntry) {
      return NextResponse.json({ error: `Invalid provider type: ${provider_type}` }, { status: 400 })
    }

    // Check if integration already exists
    const { data: existing } = await adminSupabase
      .from('integration_tenant_connections')
      .select('integration_id')
      .eq('tenant_id', tenant_id)
      .eq('integration_type', 'crm')
      .eq('integration_id', catalogEntry.integration_id)
      .is('deleted_at', null)
      .single()

    let integration

    if (existing) {
      // Update existing
      const { data, error } = await adminSupabase
        .from('integration_tenant_connections')
        .update({
          api_key_encrypted: api_key, // TODO: Encrypt before storing
          api_secret_encrypted: api_secret, // TODO: Encrypt before storing
          configuration: configuration || {},
          is_enabled: true,
          updated_at: new Date().toISOString(),
        })
        .eq('integration_id', existing.integration_id)
        .select()
        .single()

      if (error) {
        throw error
      }
      integration = data
    } else {
      // Create new
      const { data, error } = await adminSupabase
        .from('integration_tenant_connections')
        .insert({
          tenant_id,
          integration_id: catalogEntry.integration_id,
          integration_type: 'crm',
          api_key_encrypted: api_key, // TODO: Encrypt before storing
          api_secret_encrypted: api_secret, // TODO: Encrypt before storing
          configuration: configuration || {},
          is_enabled: true,
        })
        .select()
        .single()

      if (error) {
        throw error
      }
      integration = data
    }

    return NextResponse.json({ integration }, { status: existing ? 200 : 201 })
  } catch (error: any) {
    console.error('Error managing CRM integration:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

