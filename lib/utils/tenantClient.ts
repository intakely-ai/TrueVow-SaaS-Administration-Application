/**
 * Tenant App Client Utility
 * Helper functions for calling Tenant App APIs from SaaS Admin
 */

import { adminSupabase } from '@/lib/supabaseClient'

interface TenantAppConfig {
  tenant_id: string
  tenant_app_url: string
  api_key: string
}

/**
 * Get Tenant App URL and API key for a tenant
 */
export async function getTenantAppConfig(tenantId: string): Promise<TenantAppConfig | null> {
  try {
    // Get tenant configuration
    const { data: tenant, error } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, container_url, api_key')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (error || !tenant) {
      console.error('Tenant not found:', tenantId, error)
      return null
    }

    // Construct tenant app URL
    // Format: https://{tenant-slug}.truevow.law or from container_url
    const tenantAppUrl = tenant.container_url || 
      `https://${tenantId}.truevow.law` ||
      process.env.TENANT_APP_BASE_URL?.replace('{tenant_id}', tenantId) ||
      `http://localhost:8000` // Fallback for development

    // Get API key (from tenant or generate if needed)
    const apiKey = tenant.api_key || process.env.TENANT_API_KEY || 'dev-api-key'

    return {
      tenant_id: tenantId,
      tenant_app_url: tenantAppUrl,
      api_key: apiKey
    }
  } catch (error) {
    console.error('Error getting tenant app config:', error)
    return null
  }
}

/**
 * Call Tenant App API
 */
export async function callTenantAppAPI<T = any>(
  tenantId: string,
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
    body?: any
    headers?: Record<string, string>
  } = {}
): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    const config = await getTenantAppConfig(tenantId)
    if (!config) {
      return { success: false, error: 'Tenant app configuration not found' }
    }

    const url = `${config.tenant_app_url}${endpoint}`
    const method = options.method || 'GET'

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Tenant-API-Key': config.api_key,
      'X-Tenant-ID': tenantId,
      ...options.headers
    }

    const fetchOptions: RequestInit = {
      method,
      headers,
      ...(options.body && { body: JSON.stringify(options.body) })
    }

    const response = await fetch(url, fetchOptions)

    if (!response.ok) {
      const errorText = await response.text()
      return {
        success: false,
        error: `Tenant App API error: ${response.status} - ${errorText}`
      }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error: any) {
    console.error('Error calling Tenant App API:', error)
    return {
      success: false,
      error: error.message || 'Failed to call Tenant App API'
    }
  }
}

