import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/auth/sso/login/[provider]
 * Initiate SSO login flow (redirects to provider)
 */
const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});

export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { provider: string } }
) {
  try {
    const providerName = params.provider
    const { searchParams } = new URL(request.url)
    const redirectTo = searchParams.get('redirect_to') || '/dashboard'

    // Get provider configuration
    const { data: provider, error } = await adminSupabase
      .from('system_auth_sso_providers')
      .select('*')
      .eq('provider_name', providerName)
      .eq('is_enabled', true)
      .single()

    if (error || !provider) {
      return NextResponse.json({ error: 'SSO provider not found or disabled' }, { status: 404 })
    }

    // Generate state token for CSRF protection
    const state = crypto.randomUUID()
    const stateCookie = `sso_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`

    // Store state in session/cookie (in production, use secure session store)
    // For now, we'll include it in the redirect URL

    if (provider.provider_type === 'oauth2' || provider.provider_type === 'openid_connect') {
      // Build OAuth2/OIDC authorization URL
      const authParams = new URLSearchParams({
        client_id: provider.client_id || '',
        redirect_uri: provider.redirect_uri || `${process.env.NEXT_PUBLIC_APP_URL}/api/v1/auth/sso/callback/${providerName}`,
        response_type: 'code',
        scope: (provider.scopes || ['openid', 'profile', 'email']).join(' '),
        state: state,
      })

      const authUrl = `${provider.authorization_url}?${authParams.toString()}`

      // Redirect to provider
      const response = NextResponse.redirect(authUrl)
      response.headers.set('Set-Cookie', stateCookie)
      return response
    } else if (provider.provider_type === 'saml2') {
      // SAML SSO - redirect to SAML SSO URL
      // In production, generate SAML AuthnRequest
      const samlUrl = provider.saml_sso_url || ''

      const response = NextResponse.redirect(samlUrl)
      response.headers.set('Set-Cookie', stateCookie)
      return response
    }

    return NextResponse.json({ error: 'Unsupported SSO provider type' }, { status: 400 })
  } catch (error: any) {
    logger.error('Error initiating SSO login:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

