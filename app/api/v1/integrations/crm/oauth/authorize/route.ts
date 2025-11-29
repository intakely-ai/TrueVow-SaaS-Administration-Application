import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/integrations/crm/oauth/authorize
 * Initiate OAuth flow for CRM provider
 * 
 * Redirects user to CRM provider's OAuth authorization page
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const provider = searchParams.get('provider')
    const tenant_id = searchParams.get('tenant_id')

    if (!provider || !tenant_id) {
      return NextResponse.json(
        { error: 'Missing provider or tenant_id' },
        { status: 400 }
      )
    }

    // Get CRM provider OAuth configuration
    const { data: crmCatalog, error: catalogError } = await adminSupabase
      .from('integration_catalog')
      .select('*')
      .eq('integration_type', 'crm')
      .eq('provider_type', provider.toLowerCase())
      .single()

    if (catalogError || !crmCatalog) {
      return NextResponse.json(
        { error: `Unsupported CRM provider: ${provider}` },
        { status: 400 }
      )
    }

    const apiConfig = crmCatalog.api_config as any
    const oauthConfig = apiConfig?.oauth || {}

    if (!oauthConfig.authorization_url || !oauthConfig.client_id) {
      return NextResponse.json(
        { error: 'OAuth not configured for this provider' },
        { status: 400 }
      )
    }

    // Generate state token for security
    const state = Buffer.from(JSON.stringify({ tenant_id, provider })).toString('base64')
    
    // Store state in session/cache (in production, use Redis or database)
    // For now, we'll include it in the redirect URL

    // Build OAuth authorization URL
    const authUrl = new URL(oauthConfig.authorization_url)
    authUrl.searchParams.set('client_id', oauthConfig.client_id)
    authUrl.searchParams.set('redirect_uri', `${process.env.NEXT_PUBLIC_APP_URL}/api/v1/integrations/crm/oauth/callback`)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('scope', oauthConfig.scope || 'read write')
    authUrl.searchParams.set('state', state)

    // Redirect to CRM provider's OAuth page
    return NextResponse.redirect(authUrl.toString())
  } catch (error: any) {
    logger.error('Error initiating OAuth flow:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

