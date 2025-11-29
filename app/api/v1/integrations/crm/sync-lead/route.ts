import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/integrations/crm/sync-lead
 * Sync a lead from Tenant App to CRM system
 * 
 * Called by Tenant App when a lead is created/updated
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
      lead_id,
      lead_data, // Full lead object from Tenant App (new format)
      action, // 'create', 'update', 'delete'
      // Legacy format support
      session_id,
      contact,
      practice_area,
      lead_score,
      lead_grade,
      answers,
      timestamp
    } = body

    if (!tenant_id || !lead_id) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, lead_id' },
        { status: 400 }
      )
    }

    // Transform legacy format to new format if needed
    let transformedLeadData = lead_data
    if (!transformedLeadData && contact) {
      transformedLeadData = {
        first_name: contact?.first_name || contact?.name?.split(' ')[0] || '',
        last_name: contact?.last_name || contact?.name?.split(' ').slice(1).join(' ') || '',
        email: contact?.email || '',
        phone: contact?.phone || '',
        source: 'intake_call',
        status: 'new',
        notes: `Practice Area: ${practice_area || 'N/A'}\nLead Score: ${lead_score || 'N/A'}\nLead Grade: ${lead_grade || 'N/A'}`,
      }
    }

    if (!transformedLeadData) {
      return NextResponse.json(
        { error: 'Missing lead_data or contact information' },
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
      // No CRM integration configured - just log and return success
      logger.log(`No CRM integration for tenant ${tenant_id}`)
      return NextResponse.json({ 
        success: true, 
        message: 'No CRM integration configured',
        synced: false 
      })
    }

    // Check if tenant has premium tier (CRM is premium feature)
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
        syncResult = await syncToClio(crmIntegration, transformedLeadData, action || 'create')
        break
      case 'mycase':
        syncResult = await syncToMyCase(crmIntegration, transformedLeadData, action || 'create')
        break
      case 'casepeer':
        syncResult = await syncToCasepeer(crmIntegration, transformedLeadData, action || 'create')
        break
      case 'cloudlex':
        syncResult = await syncToCloudLex(crmIntegration, transformedLeadData, action || 'create')
        break
      case 'filevine':
        syncResult = await syncToFilevine(crmIntegration, transformedLeadData, action || 'create')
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
        sync_type: 'lead',
        entity_id: lead_id,
        entity_type: 'lead',
        provider: providerType,
        action: action || 'create',
        status: syncResult.success ? 'success' : 'failed',
        request_payload: transformedLeadData,
        response_payload: syncResult,
        error_message: syncResult.error || null,
        crm_entity_id: syncResult.crm_lead_id || syncResult.contact_id || null,
      })

    return NextResponse.json(syncResult)
  } catch (error: any) {
    logger.error('Error syncing lead to CRM:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

// CRM Provider Sync Functions
async function syncToClio(integration: any, leadData: any, action: string) {
  try {
    // Call Python Clio client via internal API
    const response = await fetch(`${process.env.INTERNAL_API_URL || 'http://localhost:3000'}/api/v1/integrations/crm/internal/clio/sync-lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: integration.api_key_encrypted, // TODO: Decrypt
        lead_data: leadData,
        action: action,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || 'Clio sync failed')
    }

    const data = await response.json()
    return { 
      success: true, 
      provider: 'clio', 
      action,
      crm_lead_id: data.contact_id || data.id 
    }
  } catch (error: any) {
    logger.error('Error syncing to Clio:', error)
    return { success: false, provider: 'clio', action, error: error.message }
  }
}

async function syncToMyCase(integration: any, leadData: any, action: string) {
  try {
    // Call Python MyCase client via internal API
    const response = await fetch(`${process.env.INTERNAL_API_URL || 'http://localhost:3000'}/api/v1/integrations/crm/internal/mycase/sync-lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: integration.api_key_encrypted, // TODO: Decrypt
        lead_data: leadData,
        action: action,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || 'MyCase sync failed')
    }

    const data = await response.json()
    return { 
      success: true, 
      provider: 'mycase', 
      action,
      crm_lead_id: data.contact_id || data.id 
    }
  } catch (error: any) {
    logger.error('Error syncing to MyCase:', error)
    return { success: false, provider: 'mycase', action, error: error.message }
  }
}

async function syncToCasepeer(integration: any, leadData: any, action: string) {
  try {
    const { syncLeadToCRM } = await import('@/lib/integrations/crm/fastapi-client')
    const result = await syncLeadToCRM({
      provider: 'casepeer',
      api_key: integration.api_key_encrypted, // TODO: Decrypt
      lead_data: leadData,
      action: action as 'create' | 'update' | 'delete',
      account_id: integration.account_id,
    })
    return { 
      success: result.success, 
      provider: 'casepeer', 
      action,
      crm_lead_id: result.contact_id 
    }
  } catch (error: any) {
    logger.error('Error syncing to CASEpeer:', error)
    return { success: false, provider: 'casepeer', action, error: error.message }
  }
}

async function syncToCloudLex(integration: any, leadData: any, action: string) {
  try {
    const { syncLeadToCRM } = await import('@/lib/integrations/crm/fastapi-client')
    const result = await syncLeadToCRM({
      provider: 'cloudlex',
      api_key: integration.api_key_encrypted, // TODO: Decrypt
      lead_data: leadData,
      action: action as 'create' | 'update' | 'delete',
      account_id: integration.account_id,
    })
    return { 
      success: result.success, 
      provider: 'cloudlex', 
      action,
      crm_lead_id: result.contact_id 
    }
  } catch (error: any) {
    logger.error('Error syncing to CloudLex:', error)
    return { success: false, provider: 'cloudlex', action, error: error.message }
  }
}

async function syncToFilevine(integration: any, leadData: any, action: string) {
  try {
    const { syncLeadToCRM } = await import('@/lib/integrations/crm/fastapi-client')
    const result = await syncLeadToCRM({
      provider: 'filevine',
      api_key: integration.api_key_encrypted, // TODO: Decrypt
      lead_data: leadData,
      action: action as 'create' | 'update' | 'delete',
      account_id: integration.org_id,
    })
    return { 
      success: result.success, 
      provider: 'filevine', 
      action,
      crm_lead_id: result.contact_id 
    }
  } catch (error: any) {
    logger.error('Error syncing to Filevine:', error)
    return { success: false, provider: 'filevine', action, error: error.message }
  }
}
