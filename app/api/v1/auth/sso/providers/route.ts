import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/auth/sso/providers
 * Get all enabled SSO providers
 */
export async function GET(request: NextRequest) {
  try {
    const { data: providers, error } = await adminSupabase
      .from('system_auth_sso_providers')
      .select('provider_id, provider_name, provider_type, is_enabled, auto_provision_users')
      .eq('is_enabled', true)
      .is('deleted_at', null)

    if (error) {
      logger.error('Error fetching SSO providers:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Return only public info (no secrets)
    return NextResponse.json({
      providers: (providers || []).map((p) => ({
        provider_id: p.provider_id,
        provider_name: p.provider_name,
        provider_type: p.provider_type,
        auto_provision_users: p.auto_provision_users,
      })),
    })
  } catch (error: any) {
    logger.error('Error fetching SSO providers:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/auth/sso/providers
 * Create a new SSO provider (admin only)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission (admin only)
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_USERS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to manage SSO providers' }, { status: 403 })
    }

    const body = await request.json()
    const {
      provider_name,
      provider_type,
      client_id,
      client_secret,
      authorization_url,
      token_url,
      userinfo_url,
      redirect_uri,
      scopes,
      saml_entity_id,
      saml_sso_url,
      saml_certificate,
      is_enabled,
      auto_provision_users,
      default_role,
    } = body

    if (!provider_name || !provider_type) {
      return NextResponse.json({ error: 'Missing required fields: provider_name, provider_type' }, { status: 400 })
    }

    // TODO: Encrypt secrets before storing
    const { data: provider, error } = await adminSupabase
      .from('system_auth_sso_providers')
      .insert({
        provider_name,
        provider_type,
        client_id: client_id || null,
        client_secret_encrypted: client_secret || null, // TODO: Encrypt
        authorization_url: authorization_url || null,
        token_url: token_url || null,
        userinfo_url: userinfo_url || null,
        redirect_uri: redirect_uri || null,
        scopes: scopes || [],
        saml_entity_id: saml_entity_id || null,
        saml_sso_url: saml_sso_url || null,
        saml_certificate: saml_certificate || null,
        is_enabled: is_enabled !== false,
        auto_provision_users: auto_provision_users || false,
        default_role: default_role || null,
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating SSO provider:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ provider }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating SSO provider:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

