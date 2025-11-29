import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/integrations/crm/oauth/callback
 * Handle OAuth callback from CRM provider
 * 
 * Exchanges authorization code for access token and stores it
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const error = searchParams.get('error')

    if (error) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/tools/crm?error=${encodeURIComponent(error)}`
      )
    }

    if (!code || !state) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/tools/crm?error=missing_code_or_state`
      )
    }

    // Decode state to get tenant_id and provider
    let stateData
    try {
      stateData = JSON.parse(Buffer.from(state, 'base64').toString())
    } catch (e) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/tools/crm?error=invalid_state`
      )
    }

    const { tenant_id, provider } = stateData

    // Get CRM provider OAuth configuration
    const { data: crmCatalog, error: catalogError } = await adminSupabase
      .from('integration_catalog')
      .select('*')
      .eq('integration_type', 'crm')
      .eq('provider_type', provider.toLowerCase())
      .single()

    if (catalogError || !crmCatalog) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/tools/crm?error=provider_not_found`
      )
    }

    const apiConfig = crmCatalog.api_config as any
    const oauthConfig = apiConfig?.oauth || {}

    // Exchange authorization code for access token
    const tokenResponse = await fetch(oauthConfig.token_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/v1/integrations/crm/oauth/callback`,
        client_id: oauthConfig.client_id,
        client_secret: oauthConfig.client_secret,
      }),
    })

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json().catch(() => ({}))
      logger.error('Token exchange failed:', errorData)
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/tools/crm?error=token_exchange_failed`
      )
    }

    const tokenData = await tokenResponse.json()
    const access_token = tokenData.access_token
    const refresh_token = tokenData.refresh_token

    // TODO: Encrypt tokens before storing
    const encrypted_token = access_token // Placeholder - implement encryption

    // Store or update integration connection
    const { error: upsertError } = await adminSupabase
      .from('integration_tenant_connections')
      .upsert({
        tenant_id: tenant_id,
        integration_id: crmCatalog.integration_id,
        integration_type: 'crm',
        api_key_encrypted: encrypted_token,
        refresh_token_encrypted: refresh_token, // If provided
        is_enabled: true,
        connected_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'tenant_id,integration_id',
      })

    if (upsertError) {
      logger.error('Error storing integration:', upsertError)
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/tools/crm?error=storage_failed`
      )
    }

    // Redirect back to CRM management page with success
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/tools/crm?success=connected&provider=${provider}`
    )
  } catch (error: any) {
    logger.error('Error handling OAuth callback:', error)
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/tools/crm?error=${encodeURIComponent(error.message)}`
    )
  }
}

