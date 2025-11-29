import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/integrations/crm/sync-booking
 * Sync a booking/appointment from Tenant App to CRM system
 * 
 * Called by Tenant App when a booking is created/updated
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      tenant_id,
      booking_id,
      booking_data, // Full booking object from Tenant App
      action, // 'create', 'update', 'delete'
    } = body

    if (!tenant_id || !booking_id || !booking_data) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, booking_id, booking_data' },
        { status: 400 }
      )
    }

    // Get tenant's CRM integration
    const { data: crmIntegration, error: crmError } = await adminSupabase
      .from('integration_tenant_connections')
      .select(`
        *,
        integration_catalog (
          integration_name,
          provider_type,
          api_config
        )
      `)
      .eq('tenant_id', tenant_id)
      .eq('integration_type', 'crm')
      .eq('is_enabled', true)
      .is('deleted_at', null)
      .single()

    if (crmError || !crmIntegration) {
      // No CRM integration configured
      logger.log(`No CRM integration for tenant ${tenant_id}`)
      return NextResponse.json({ 
        success: true, 
        message: 'No CRM integration configured',
        synced: false 
      })
    }

    // Check premium tier
    const { data: subscription } = await adminSupabase
      .from('pricing_subscriptions')
      .select('pricing_tiers(tier_name)')
      .eq('tenant_id', tenant_id)
      .is('deleted_at', null)
      .single()

    const tierName = subscription?.pricing_tiers?.tier_name || ''
    if (!tierName.toLowerCase().includes('premium')) {
      return NextResponse.json({ 
        success: true, 
        message: 'CRM integration requires Premium tier',
        synced: false 
      })
    }

    // Route to appropriate CRM provider
    const providerType = crmIntegration.integration_catalog?.provider_type || ''
    let syncResult

    switch (providerType.toLowerCase()) {
      case 'clio':
        syncResult = await syncBookingToClio(crmIntegration, booking_data, action || 'create')
        break
      case 'mycase':
        syncResult = await syncBookingToMyCase(crmIntegration, booking_data, action || 'create')
        break
      case 'casepeer':
        syncResult = await syncBookingToCasepeer(crmIntegration, booking_data, action || 'create')
        break
      case 'cloudlex':
        syncResult = await syncBookingToCloudLex(crmIntegration, booking_data, action || 'create')
        break
      case 'filevine':
        syncResult = await syncBookingToFilevine(crmIntegration, booking_data, action || 'create')
        break
      default:
        return NextResponse.json({ 
          error: `Unsupported CRM provider: ${providerType}` 
        }, { status: 400 })
    }

    // Log sync result
    await adminSupabase
      .from('crm_sync_logs')
      .insert({
        tenant_id: tenant_id,
        integration_id: crmIntegration.integration_id,
        sync_type: 'booking',
        entity_id: booking_id,
        entity_type: 'booking',
        provider: providerType,
        action: action || 'create',
        status: syncResult.success ? 'success' : 'failed',
        request_payload: booking_data,
        response_payload: syncResult,
        error_message: syncResult.error || null,
        crm_entity_id: syncResult.crm_event_id || null,
      })

    return NextResponse.json(syncResult)
  } catch (error: any) {
    logger.error('Error syncing booking to CRM:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

// CRM Provider Booking Sync Functions
async function syncBookingToClio(integration: any, bookingData: any, action: string) {
  try {
    const { syncBookingToCRM } = await import('@/lib/integrations/crm/fastapi-client')
    const result = await syncBookingToCRM({
      provider: 'clio',
      api_key: integration.api_key_encrypted, // TODO: Decrypt
      booking_data: bookingData,
      action: action as 'create' | 'update' | 'delete',
    })
    return { 
      success: result.success, 
      provider: 'clio', 
      action,
      crm_event_id: result.event_id 
    }
  } catch (error: any) {
    logger.error('Error syncing booking to Clio:', error)
    return { success: false, provider: 'clio', action, error: error.message }
  }
}

async function syncBookingToMyCase(integration: any, bookingData: any, action: string) {
  try {
    const { syncBookingToCRM } = await import('@/lib/integrations/crm/fastapi-client')
    const result = await syncBookingToCRM({
      provider: 'mycase',
      api_key: integration.api_key_encrypted, // TODO: Decrypt
      booking_data: bookingData,
      action: action as 'create' | 'update' | 'delete',
    })
    return { 
      success: result.success, 
      provider: 'mycase', 
      action,
      crm_event_id: result.event_id 
    }
  } catch (error: any) {
    logger.error('Error syncing booking to MyCase:', error)
    return { success: false, provider: 'mycase', action, error: error.message }
  }
}

async function syncBookingToCasepeer(integration: any, bookingData: any, action: string) {
  try {
    const { syncBookingToCRM } = await import('@/lib/integrations/crm/fastapi-client')
    const result = await syncBookingToCRM({
      provider: 'casepeer',
      api_key: integration.api_key_encrypted, // TODO: Decrypt
      booking_data: bookingData,
      action: action as 'create' | 'update' | 'delete',
      account_id: integration.account_id,
    })
    return { 
      success: result.success, 
      provider: 'casepeer', 
      action,
      crm_event_id: result.event_id 
    }
  } catch (error: any) {
    logger.error('Error syncing booking to CASEpeer:', error)
    return { success: false, provider: 'casepeer', action, error: error.message }
  }
}

async function syncBookingToCloudLex(integration: any, bookingData: any, action: string) {
  try {
    const { syncBookingToCRM } = await import('@/lib/integrations/crm/fastapi-client')
    const result = await syncBookingToCRM({
      provider: 'cloudlex',
      api_key: integration.api_key_encrypted, // TODO: Decrypt
      booking_data: bookingData,
      action: action as 'create' | 'update' | 'delete',
      account_id: integration.account_id,
    })
    return { 
      success: result.success, 
      provider: 'cloudlex', 
      action,
      crm_event_id: result.event_id 
    }
  } catch (error: any) {
    logger.error('Error syncing booking to CloudLex:', error)
    return { success: false, provider: 'cloudlex', action, error: error.message }
  }
}

async function syncBookingToFilevine(integration: any, bookingData: any, action: string) {
  try {
    const { syncBookingToCRM } = await import('@/lib/integrations/crm/fastapi-client')
    const result = await syncBookingToCRM({
      provider: 'filevine',
      api_key: integration.api_key_encrypted, // TODO: Decrypt
      booking_data: bookingData,
      action: action as 'create' | 'update' | 'delete',
      account_id: integration.org_id,
    })
    return { 
      success: result.success, 
      provider: 'filevine', 
      action,
      crm_event_id: result.event_id 
    }
  } catch (error: any) {
    logger.error('Error syncing booking to Filevine:', error)
    return { success: false, provider: 'filevine', action, error: error.message }
  }
}
