/**
 * FastAPI CRM Service Client
 * Replaces spawn() calls with HTTP requests to FastAPI service
 */

const CRM_API_URL = process.env.CRM_API_URL || 'http://localhost:8001'

export interface SyncLeadRequest {
  provider: string
  api_key: string
  lead_data: Record<string, any>
  action?: 'create' | 'update' | 'delete'
  account_id?: string
}

export interface SyncBookingRequest {
  provider: string
  api_key: string
  booking_data: Record<string, any>
  action?: 'create' | 'update' | 'delete'
  account_id?: string
}

export interface SyncResponse {
  success: boolean
  provider: string
  action: string
  contact_id?: string
  event_id?: string
  error?: string
}

/**
 * Sync a lead to CRM via FastAPI service
 */
export async function syncLeadToCRM(request: SyncLeadRequest): Promise<SyncResponse> {
  try {
    const response = await fetch(`${CRM_API_URL}/sync-lead`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(error.error || `HTTP ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Error calling CRM API:', error)
    return {
      success: false,
      provider: request.provider,
      action: request.action || 'create',
      error: error.message || 'Failed to sync lead',
    }
  }
}

/**
 * Sync a booking to CRM via FastAPI service
 */
export async function syncBookingToCRM(request: SyncBookingRequest): Promise<SyncResponse> {
  try {
    const response = await fetch(`${CRM_API_URL}/sync-booking`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(error.error || `HTTP ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error('Error calling CRM API:', error)
    return {
      success: false,
      provider: request.provider,
      action: request.action || 'create',
      error: error.message || 'Failed to sync booking',
    }
  }
}

/**
 * Health check for CRM API service
 */
export async function checkCRMAPIHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${CRM_API_URL}/health`, {
      method: 'GET',
    })
    return response.ok
  } catch (error) {
    return false
  }
}

