import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tenants/[tenant_id]/settings
 * Get tenant settings (all tabs)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
params
  })
): { params: { tenant_id: string } }
) {
  try {
    const tenantId = params.tenant_id

    // Fetch tenant account
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('*')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found')
    }

    // Fetch tenant settings
    const { data: settings } = await adminSupabase
      .from('tenant_settings')
      .select('*')
      .eq('tenant_id', tenantId)
      .single()

    // Fetch integrations
    const { data: integrations } = await adminSupabase
      .from('tenant_integrations')
      .select('*')
      .eq('tenant_id', tenantId)
      .single()

    // Fetch compliance
    const { data: compliance } = await adminSupabase
      .from('tenant_compliance')
      .select('*')
      .eq('tenant_id', tenantId)
      .single()

    // Fetch notifications
    const { data: notifications } = await adminSupabase
      .from('tenant_notifications')
      .select('*')
      .eq('tenant_id', tenantId)
      .single()

    // Fetch subscription
    const { data: subscription } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        pricing_tier:pricing_tiers(*)
      `)
      .eq('tenant_id', tenantId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    // Build response
    const response = {
      // Profile
      firmName: tenant.firm_name || '',
      logoUrl: settings?.logo_url || '',
      address: settings?.address || '',
      barNumber: settings?.bar_number || '',
      practiceAreas: tenant.practice_areas || [],
      timezone: settings?.timezone || 'America/Los_Angeles',
      defaultLanguage: (settings?.default_language || 'en') as 'en' | 'es',
      // Integrations
      twilioSid: integrations?.twilio_account_sid || '',
      twilioAuthToken: integrations?.twilio_auth_token || '',
      primaryPhoneNumber: integrations?.primary_phone_number || '',
      clioApiKey: integrations?.crm_api_key || '',
      googleCalendarConnected: integrations?.calendar_provider === 'google',
      enabledChannels: (integrations?.enabled_channels || ['web_chat']) as ('phone' | 'web_chat' | 'web_voice' | 'sms')[],
      // Compliance
      tcpaConsentText: compliance?.tcpa_consent_text || '',
      hipaaRedactionEnabled: compliance?.hipaa_redaction_enabled || false,
      uplDisclaimerText: compliance?.upl_disclaimer || '',
      engagementLetterUrl: compliance?.engagement_letter_url || '',
      llmEnabled: false, // Always false
      // Voice & AI
      voicePreference: (settings?.voice_preference || 'benjamin') as 'benjamin' | 'carmelo',
      vadSensitivity: (settings?.vad_sensitivity || 'medium') as 'low' | 'medium' | 'high',
      // Notifications
      newLeadEmails: notifications?.new_lead_emails || [],
      bookingEmails: notifications?.booking_emails || [],
      systemAlertEmails: notifications?.system_alert_emails || [],
      newLeadSmsNumbers: notifications?.new_lead_sms_numbers || [],
      notifications: {
        recipients: notifications?.recipients || [],
        rules: notifications?.rules || {},
      },
      // Billing
      planName: (subscription?.pricing_tier?.tier_name || 'Free Trial') as 'Free Trial' | 'Basic' | 'Pro' | 'Enterprise',
      planStatus: (subscription?.status || 'trialing') as 'active' | 'trialing' | 'past_due',
      actualPriceMonthly: subscription?.pricing_tier?.monthly_price || 0,
      currentPeriodStart: subscription?.billing_cycle_start || '',
      currentPeriodEnd: subscription?.billing_cycle_end || '',
      callsThisMonth: 0, // TODO: Calculate from usage_metrics
      bookingsThisMonth: 0, // TODO: Calculate from usage_metrics
      totalCallsLimit: subscription?.pricing_tier?.max_calls_per_month || null,
      modules: {
        intake: true,
        draft: false,
        settle: false,
        connect: false,
      },
    }

    return NextResponse.json(response)
  } catch (error: any) {
    logger.error('Error fetching tenant settings:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

/**
 * PATCH /api/v1/tenants/[tenant_id]/settings
 * Update tenant settings (all tabs)
 */
export const PATCH = withErrorHandler(
  withAuth(async (request: NextRequest, context?: { params: any }) => {
params
  })
): { params: { tenant_id: string } }
) {
  try {
    const tenantId = params.tenant_id
    const body = await request.json()
    const tab = body.tab // 'profile', 'integrations', 'compliance', 'voice-ai', 'notifications'

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      throw ApiErrors.NOT_FOUND('Tenant not found')
    }

    if (tab === 'profile') {
      // Update tenant_settings
      const settingsUpdate: any = {
        updated_at: new Date().toISOString(),
      }
      if (body.firmName !== undefined) settingsUpdate.firm_name = body.firmName
      if (body.logoUrl !== undefined) settingsUpdate.logo_url = body.logoUrl
      if (body.address !== undefined) settingsUpdate.address = body.address
      if (body.barNumber !== undefined) settingsUpdate.bar_number = body.barNumber
      if (body.timezone !== undefined) settingsUpdate.timezone = body.timezone
      if (body.defaultLanguage !== undefined) settingsUpdate.default_language = body.defaultLanguage

      // Update core_tenants
      const tenantUpdate: any = {
        updated_at: new Date().toISOString(),
      }
      if (body.firmName !== undefined) tenantUpdate.firm_name = body.firmName
      if (body.practiceAreas !== undefined) tenantUpdate.practice_areas = body.practiceAreas

      await adminSupabase.from('tenant_settings').upsert({
        tenant_id: tenantId,
        ...settingsUpdate,
      })

      await adminSupabase
        .from('core_tenants')
        .update(tenantUpdate)
        .eq('tenant_id', tenantId)
    } else if (tab === 'integrations') {
      // Update tenant_integrations
      const integrationsUpdate: any = {
        updated_at: new Date().toISOString(),
      }
      if (body.twilioSid !== undefined) integrationsUpdate.twilio_account_sid = body.twilioSid
      if (body.twilioAuthToken !== undefined) integrationsUpdate.twilio_auth_token = body.twilioAuthToken
      if (body.primaryPhoneNumber !== undefined) integrationsUpdate.primary_phone_number = body.primaryPhoneNumber
      if (body.clioApiKey !== undefined) integrationsUpdate.crm_api_key = body.clioApiKey
      if (body.enabledChannels !== undefined) integrationsUpdate.enabled_channels = body.enabledChannels

      await adminSupabase.from('tenant_integrations').upsert({
        tenant_id: tenantId,
        ...integrationsUpdate,
      })
    } else if (tab === 'compliance') {
      // Update tenant_compliance
      const complianceUpdate: any = {
        updated_at: new Date().toISOString(),
      }
      if (body.tcpaConsentText !== undefined) complianceUpdate.tcpa_consent_text = body.tcpaConsentText
      if (body.hipaaRedactionEnabled !== undefined) complianceUpdate.hipaa_redaction_enabled = body.hipaaRedactionEnabled
      if (body.uplDisclaimerText !== undefined) complianceUpdate.upl_disclaimer = body.uplDisclaimerText
      if (body.engagementLetterUrl !== undefined) complianceUpdate.engagement_letter_url = body.engagementLetterUrl

      await adminSupabase.from('tenant_compliance').upsert({
        tenant_id: tenantId,
        ...complianceUpdate,
      })
    } else if (tab === 'voice-ai') {
      // Update tenant_settings
      const settingsUpdate: any = {
        updated_at: new Date().toISOString(),
      }
      if (body.voicePreference !== undefined) settingsUpdate.voice_preference = body.voicePreference
      if (body.vadSensitivity !== undefined) settingsUpdate.vad_sensitivity = body.vadSensitivity

      await adminSupabase.from('tenant_settings').upsert({
        tenant_id: tenantId,
        ...settingsUpdate,
      })
    } else if (tab === 'notifications') {
      // Update tenant_notifications
      const notificationsUpdate: any = {
        updated_at: new Date().toISOString(),
      }
      if (body.newLeadEmails !== undefined) notificationsUpdate.new_lead_emails = body.newLeadEmails
      if (body.bookingEmails !== undefined) notificationsUpdate.booking_emails = body.bookingEmails
      if (body.systemAlertEmails !== undefined) notificationsUpdate.system_alert_emails = body.systemAlertEmails
      if (body.newLeadSmsNumbers !== undefined) notificationsUpdate.new_lead_sms_numbers = body.newLeadSmsNumbers
      if (body.notifications !== undefined) {
        notificationsUpdate.recipients = body.notifications.recipients
        notificationsUpdate.rules = body.notifications.rules
      }

      await adminSupabase.from('tenant_notifications').upsert({
        tenant_id: tenantId,
        ...notificationsUpdate,
      })
    }

    return createSuccessResponse({ success: true  })
  } catch (error: any) {
    logger.error('Error updating tenant settings:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
}

