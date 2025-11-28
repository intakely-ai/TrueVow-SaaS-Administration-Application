/**
 * Unified CRM Orchestrator
 * Routes CRM sync requests to appropriate provider
 */

import { adminSupabase } from '@/lib/supabaseClient'

interface CRMLead {
  tenant_id: string
  lead_id: string
  lead_data: {
    first_name: string
    last_name: string
    email: string
    phone: string
    source: string
    status: string
    notes?: string
  }
  action: 'create' | 'update' | 'delete'
}

interface CRMBooking {
  tenant_id: string
  booking_id: string
  booking_data: {
    client_id: string
    matter_id?: string
    start_time: string
    end_time: string
    attorney_id: string
    location?: string
  }
  action: 'create' | 'update' | 'delete'
}

interface CRMIntegration {
  integration_id: string
  tenant_id: string
  provider_type: string
  api_key_encrypted?: string
  configuration?: any
}

/**
 * Get CRM integration for tenant
 */
export async function getCRMIntegration(tenantId: string): Promise<CRMIntegration | null> {
  const { data, error } = await adminSupabase
    .from('integration_tenant_connections')
    .select(`
      *,
      integration_catalog (
        provider_type,
        api_config
      )
    `)
    .eq('tenant_id', tenantId)
    .eq('integration_type', 'crm')
    .eq('is_enabled', true)
    .is('deleted_at', null)
    .single()

  if (error || !data) {
    return null
  }

  return {
    integration_id: data.integration_id,
    tenant_id: data.tenant_id,
    provider_type: data.integration_catalog?.provider_type || '',
    api_key_encrypted: data.api_key_encrypted,
    configuration: data.configuration,
  }
}

/**
 * Sync lead to CRM (calls Python service)
 */
export async function syncLeadToCRM(
  integration: CRMIntegration,
  lead: CRMLead
): Promise<{ success: boolean; crm_lead_id?: string; error?: string }> {
  try {
    // Call Python CRM service via API or direct import
    // For now, we'll use a Next.js API route that calls Python
    const response = await fetch('/api/v1/integrations/crm/internal/sync-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: integration.provider_type,
        api_key: integration.api_key_encrypted, // TODO: Decrypt
        lead_data: lead.lead_data,
        action: lead.action,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'CRM sync failed' }
    }

    const data = await response.json()
    return { success: true, crm_lead_id: data.crm_lead_id }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Sync booking to CRM (calls Python service)
 */
export async function syncBookingToCRM(
  integration: CRMIntegration,
  booking: CRMBooking
): Promise<{ success: boolean; crm_event_id?: string; error?: string }> {
  try {
    const response = await fetch('/api/v1/integrations/crm/internal/sync-booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: integration.provider_type,
        api_key: integration.api_key_encrypted, // TODO: Decrypt
        booking_data: booking.booking_data,
        action: booking.action,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.message || 'CRM sync failed' }
    }

    const data = await response.json()
    return { success: true, crm_event_id: data.crm_event_id }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

