/**
 * Twilio Phone Number Provisioning Service
 * 
 * Handles provisioning phone numbers for tenants:
 * 1. Search for available numbers
 * 2. Purchase number from Twilio
 * 3. Configure webhook URL
 * 4. Store in database
 */

import { adminSupabase } from '@/lib/supabaseClient'
import {
  searchAvailableNumbers,
  purchasePhoneNumber,
  configurePhoneNumberWebhook,
  releasePhoneNumber,
} from './client'

interface ProvisionPhoneNumberOptions {
  tenantId: string
  state?: string
  areaCode?: string
  webhookBaseUrl?: string
  friendlyName?: string
}

interface ProvisionResult {
  success: boolean
  phoneNumber?: string
  twilioSid?: string
  error?: string
}

/**
 * Provision a phone number for a tenant
 * 
 * This is the main function called during tenant onboarding
 */
export async function provisionPhoneNumberForTenant(
  options: ProvisionPhoneNumberOptions
): Promise<ProvisionResult> {
  try {
    const { tenantId, state = 'US', areaCode, webhookBaseUrl, friendlyName } = options

    // Step 1: Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, slug')
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .single()

    if (tenantError || !tenant) {
      return {
        success: false,
        error: `Tenant not found: ${tenantId}`,
      }
    }

    // Step 2: Search for available numbers
    const availableNumbers = await searchAvailableNumbers(state, areaCode, 10)
    if (availableNumbers.length === 0) {
      return {
        success: false,
        error: `No available phone numbers found for state: ${state}${areaCode ? `, area code: ${areaCode}` : ''}`,
      }
    }

    // Step 3: Purchase the first available number
    const selectedNumber = availableNumbers[0]
    const purchaseResult = await purchasePhoneNumber(
      selectedNumber.phoneNumber,
      friendlyName || `${tenant.slug || tenantId} - Main Line`
    )

    // Step 4: Configure webhook URL
    if (webhookBaseUrl) {
      const webhookUrl = `${webhookBaseUrl}/webhooks/twilio/incoming`
      await configurePhoneNumberWebhook(purchaseResult.sid, webhookUrl, 'POST')
    }

    // Step 5: Store in database
    const { error: dbError } = await adminSupabase.from('tenant_phone_numbers').insert({
      tenant_id: tenantId,
      phone_number: purchaseResult.phoneNumber,
      twilio_sid: purchaseResult.sid,
      is_primary: true,
      assigned_at: new Date().toISOString(),
    })

    if (dbError) {
      // If database insert fails, try to release the number
      try {
        await releasePhoneNumber(purchaseResult.sid)
      } catch (releaseError) {
        console.error('Failed to release number after DB error:', releaseError)
      }

      return {
        success: false,
        error: `Database error: ${dbError.message}`,
      }
    }

    // Step 6: Update tenant record
    await adminSupabase
      .from('core_tenants')
      .update({
        twilio_phone_number: purchaseResult.phoneNumber,
        phone_channel_enabled: true,
      })
      .eq('tenant_id', tenantId)

    return {
      success: true,
      phoneNumber: purchaseResult.phoneNumber,
      twilioSid: purchaseResult.sid,
    }
  } catch (error: any) {
    console.error('Error provisioning phone number:', error)
    return {
      success: false,
      error: error.message || 'Failed to provision phone number',
    }
  }
}

/**
 * Release a phone number from a tenant
 */
export async function releasePhoneNumberFromTenant(
  tenantId: string,
  phoneNumber: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get Twilio SID from database
    const { data: phoneRecord, error: fetchError } = await adminSupabase
      .from('tenant_phone_numbers')
      .select('twilio_sid')
      .eq('tenant_id', tenantId)
      .eq('phone_number', phoneNumber)
      .is('deleted_at', null)
      .single()

    if (fetchError || !phoneRecord) {
      return {
        success: false,
        error: 'Phone number not found for tenant',
      }
    }

    // Release from Twilio
    await releasePhoneNumber(phoneRecord.twilio_sid)

    // Mark as deleted in database
    await adminSupabase
      .from('tenant_phone_numbers')
      .update({ deleted_at: new Date().toISOString() })
      .eq('tenant_id', tenantId)
      .eq('phone_number', phoneNumber)

    return { success: true }
  } catch (error: any) {
    console.error('Error releasing phone number:', error)
    return {
      success: false,
      error: error.message || 'Failed to release phone number',
    }
  }
}

