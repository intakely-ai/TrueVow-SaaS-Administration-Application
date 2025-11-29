import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';

/**
 * GET /api/v1/tenants/{tenant_id}/config
 * Get tenant configuration for Tenant App
 * 
 * This endpoint is used by Tenant App to fetch its configuration on startup
 * and for periodic refreshes. It combines data from multiple tables to provide
 * a complete configuration object.
 * 
 * Authentication: Bearer {tenant_api_key} (to be implemented)
 */
export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { tenant_id: string } }
) {
  try {
    const tenantId = params.tenant_id

    // Verify tenant exists and is active
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name, status, slug')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    if (tenant.status !== 'active' && tenant.status !== 'trial') {
      return NextResponse.json({ error: 'Tenant is not active' }, { status: 403 })
    }

    // Fetch subscription and plan details
    const { data: subscription } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        status,
        pricing_tiers (
          tier_code,
          tier_name,
          price_monthly,
          features,
          limits
        )
      `)
      .eq('tenant_id', tenantId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    const pricingTier = subscription?.pricing_tiers
    const planType = pricingTier?.tier_code || 'free_webchat'

    // Fetch integrations
    const { data: integrations } = await adminSupabase
      .from('tenant_integrations')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    // Fetch compliance settings
    const { data: compliance } = await adminSupabase
      .from('tenant_compliance')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    // Fetch tenant settings (voice, language, etc.)
    const { data: settings } = await adminSupabase
      .from('tenant_settings')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    // Fetch notifications configuration
    const { data: notifications } = await adminSupabase
      .from('tenant_notifications')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    // Fetch calendar connections
    const { data: calendarConnections } = await adminSupabase
      .from('tenant_calendar_connections')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .limit(1)
      .single()

    // Build plan features from pricing tier
    const planFeatures = pricingTier?.features || {}
    const planLimits = pricingTier?.limits || {}

    // Build response
    const config = {
      tenant_id: tenant.tenant_id,
      firm_name: tenant.firm_name,
      plan: {
        type: planType,
        features: {
          phone_intake: planFeatures.phone_intake || false,
          web_chat: planFeatures.web_chat || false,
          web_voice: planFeatures.web_voice || false,
          sms: planFeatures.sms || false,
        },
        limits: {
          monthly_free_bookings: planLimits.monthly_free_bookings || 0,
          max_bookings_per_month: planLimits.max_bookings_per_month || null,
        },
      },
      integrations: {
        twilio: {
          account_sid: integrations?.twilio_account_sid || '',
          auth_token: integrations?.twilio_auth_token || '',
          phone_number: integrations?.primary_phone_number || '',
        },
        calendar: {
          provider: calendarConnections?.provider || null,
          calendar_id: calendarConnections?.calendar_id || null,
          sync_enabled: calendarConnections?.sync_enabled || false,
        },
        crm: {
          provider: integrations?.crm_provider || null,
          api_key: integrations?.crm_api_key || null,
          sync_enabled: integrations?.crm_sync_enabled || false,
        },
      },
      compliance: {
        tcpa_consent_text: compliance?.tcpa_consent_text || '',
        tcpa_consent_required: compliance?.tcpa_consent_required || true,
        hipaa_redaction_enabled: compliance?.hipaa_redaction_enabled || false,
        upl_disclaimer: compliance?.upl_disclaimer_text || '',
        engagement_letter_url: compliance?.engagement_letter_url || null,
      },
      voice: {
        voice_id: settings?.voice_preference || 'benjamin',
        vad_sensitivity: settings?.vad_sensitivity || 'medium',
        language: settings?.default_language || 'en',
      },
      notifications: {
        recipients: notifications?.recipients || [],
        rules: notifications?.rules || {},
      },
    }

    return NextResponse.json(config)
  } catch (error: any) {
    logger.error('Error fetching tenant config:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
