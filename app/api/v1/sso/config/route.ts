import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { hasPermission, Permissions } from '@/lib/rbac'
import crypto from 'crypto'

/**
 * GET /api/v1/sso/config
 * Get SSO configurations for tenant
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view SSO config' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')

    let query = adminSupabase
      .from('sso_configurations')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data: configs, error } = await query

    if (error) {
      console.error('Error fetching SSO configs:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Don't expose secrets in response
    const sanitizedConfigs = (configs || []).map((config: any) => ({
      ...config,
      oauth_client_secret_encrypted: config.oauth_client_secret_encrypted ? '[ENCRYPTED]' : null,
      saml_private_key_encrypted: config.saml_private_key_encrypted ? '[ENCRYPTED]' : null,
    }))

    return NextResponse.json({ configurations: sanitizedConfigs })
  } catch (error: any) {
    console.error('Error fetching SSO configs:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sso/config
 * Create a new SSO configuration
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
      return NextResponse.json({ error: 'Forbidden: No permission to create SSO config' }, { status: 403 })
    }

    const body = await request.json()
    const {
      tenant_id,
      provider_type,
      provider_name,
      provider_domain,
      saml_entity_id,
      saml_sso_url,
      saml_certificate,
      saml_private_key,
      oauth_client_id,
      oauth_client_secret,
      oauth_authorization_url,
      oauth_token_url,
      oauth_user_info_url,
      oauth_scopes,
      attribute_mapping,
      is_active,
      enforce_sso,
      allow_password_fallback,
    } = body

    if (!provider_type || !provider_name) {
      return NextResponse.json({ error: 'Missing required fields: provider_type, provider_name' }, { status: 400 })
    }

    // Encrypt sensitive data
    const encryptionKey = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'
    let encryptedClientSecret = null
    let encryptedPrivateKey = null

    if (oauth_client_secret) {
      const cipher = crypto.createCipher('aes-256-cbc', encryptionKey)
      encryptedClientSecret = cipher.update(oauth_client_secret, 'utf8', 'hex')
      encryptedClientSecret += cipher.final('hex')
    }

    if (saml_private_key) {
      const cipher = crypto.createCipher('aes-256-cbc', encryptionKey)
      encryptedPrivateKey = cipher.update(saml_private_key, 'utf8', 'hex')
      encryptedPrivateKey += cipher.final('hex')
    }

    const { data: config, error } = await adminSupabase
      .from('sso_configurations')
      .insert({
        tenant_id: tenant_id || null,
        provider_type,
        provider_name,
        provider_domain: provider_domain || null,
        saml_entity_id: saml_entity_id || null,
        saml_sso_url: saml_sso_url || null,
        saml_certificate: saml_certificate || null,
        saml_private_key_encrypted: encryptedPrivateKey,
        oauth_client_id: oauth_client_id || null,
        oauth_client_secret_encrypted: encryptedClientSecret,
        oauth_authorization_url: oauth_authorization_url || null,
        oauth_token_url: oauth_token_url || null,
        oauth_user_info_url: oauth_user_info_url || null,
        oauth_scopes: oauth_scopes || [],
        attribute_mapping: attribute_mapping || {},
        is_active: is_active !== false,
        enforce_sso: enforce_sso || false,
        allow_password_fallback: allow_password_fallback !== false,
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating SSO config:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Sanitize response
    const sanitizedConfig = {
      ...config,
      oauth_client_secret_encrypted: config.oauth_client_secret_encrypted ? '[ENCRYPTED]' : null,
      saml_private_key_encrypted: config.saml_private_key_encrypted ? '[ENCRYPTED]' : null,
    }

    return NextResponse.json({ configuration: sanitizedConfig }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating SSO config:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

