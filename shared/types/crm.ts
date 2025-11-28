/**
 * Shared CRM Integration Types
 * Used by both SaaS Admin and Tenant App
 */

export interface CRMLead {
  tenant_id: string
  lead_id: string
  lead_data: {
    first_name: string
    last_name: string
    email: string
    phone: string
    source: string // 'intake_call', 'web_form', 'referral', etc.
    status: string // 'new', 'contacted', 'qualified', 'converted', etc.
    notes?: string
    metadata?: Record<string, any>
  }
  action: 'create' | 'update' | 'delete'
}

export interface CRMBooking {
  tenant_id: string
  booking_id: string
  booking_data: {
    client_id: string
    matter_id?: string
    start_time: string // ISO 8601
    end_time: string // ISO 8601
    attorney_id: string
    location?: string
    notes?: string
    metadata?: Record<string, any>
  }
  action: 'create' | 'update' | 'delete'
}

export interface CRMSyncResponse {
  success: boolean
  provider: 'clio' | 'mycase' | 'casepeer' | 'cloudlex' | 'filevine'
  action: 'create' | 'update' | 'delete'
  crm_lead_id?: string
  crm_event_id?: string
  error?: string
  synced: boolean
}

export interface CRMProvider {
  integration_id: string
  integration_name: string
  provider_type: 'clio' | 'mycase' | 'casepeer' | 'cloudlex' | 'filevine'
  pi_priority?: number | null // 1-3 for PI-specific CRMs
  pi_specific: boolean
  is_active: boolean
}

