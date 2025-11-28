import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/integrations/helpscout
 * Get HelpScout integration configuration
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')

    // Get HelpScout configuration from tenant_integrations table
    const { data: helpscoutIntegration, error } = await adminSupabase
      .from('tenant_integrations')
      .select('*')
      .eq('tenant_id', tenantId || '')
      .eq('integration_type', 'other')
      .eq('integration_name', 'HelpScout')
      .is('deleted_at', null)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching HelpScout integration:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!helpscoutIntegration) {
      return NextResponse.json({
        status: 'not_configured',
        isEnabled: false,
      })
    }

    return NextResponse.json({
      status: helpscoutIntegration.is_enabled ? 'configured' : 'not_configured',
      isEnabled: helpscoutIntegration.is_enabled,
      appId: helpscoutIntegration.configuration?.app_id || null,
      apiKey: helpscoutIntegration.api_key_encrypted ? '***' : null,
      lastSyncAt: helpscoutIntegration.last_sync_at,
      syncStatus: helpscoutIntegration.sync_status,
      errorMessage: helpscoutIntegration.error_message,
    })
  } catch (error: any) {
    console.error('Error fetching HelpScout integration:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/integrations/helpscout
 * Save HelpScout integration configuration
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, app_id, api_key, is_enabled } = body

    if (!tenant_id || !app_id || !api_key) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, app_id, api_key' },
        { status: 400 }
      )
    }

    // Upsert HelpScout integration
    const { data: integration, error } = await adminSupabase
      .from('tenant_integrations')
      .upsert(
        {
          tenant_id,
          integration_type: 'other',
          integration_name: 'HelpScout',
          integration_provider: 'HelpScout',
          is_enabled: is_enabled !== undefined ? is_enabled : true,
          configuration: {
            app_id: app_id,
          },
          api_key_encrypted: api_key, // TODO: Encrypt this before storing
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'tenant_id,integration_name' }
      )
      .select()
      .single()

    if (error) {
      console.error('Error saving HelpScout integration:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ integration, success: true })
  } catch (error: any) {
    console.error('Error saving HelpScout integration:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/integrations/helpscout/sync
 * Sync HelpScout tickets/conversations
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id } = body

    if (!tenant_id) {
      return NextResponse.json({ error: 'Missing required field: tenant_id' }, { status: 400 })
    }

    // Get HelpScout configuration
    const { data: integration, error: fetchError } = await adminSupabase
      .from('tenant_integrations')
      .select('*')
      .eq('tenant_id', tenant_id)
      .eq('integration_name', 'HelpScout')
      .is('deleted_at', null)
      .single()

    if (fetchError || !integration || !integration.is_enabled) {
      return NextResponse.json({ error: 'HelpScout integration not configured or enabled' }, { status: 404 })
    }

    // TODO: Implement actual HelpScout API sync
    // 1. Use HelpScout API to fetch conversations/tickets
    // 2. Map to support_tickets table
    // 3. Update sync status

    // For now, simulate sync
    const syncStatus = 'success'
    const syncedCount = 0

    // Update sync status
    await adminSupabase
      .from('tenant_integrations')
      .update({
        last_sync_at: new Date().toISOString(),
        sync_status: syncStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('integration_id', integration.integration_id)

    return NextResponse.json({
      success: syncStatus === 'success',
      syncedCount,
      lastSyncAt: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error('Error syncing HelpScout:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

