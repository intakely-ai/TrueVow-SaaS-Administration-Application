/**
 * Twilio Client - Account-Level Operations
 * 
 * Handles Twilio API operations for phone number provisioning,
 * webhook configuration, and account management.
 * 
 * Based on Multi-Agent Coordination Framework:
 * - SaaS Admin owns: Account management, phone provisioning, webhook config
 * - Tenant App owns: Call handling, webhook endpoints
 */

import { adminSupabase } from '@/lib/supabaseClient'

interface TwilioCredentials {
  accountSid: string
  authToken: string
}

interface TwilioPhoneNumber {
  phoneNumber: string
  friendlyName?: string
  sid: string
  voiceUrl?: string
  voiceMethod?: string
  capabilities: {
    voice: boolean
    sms: boolean
    mms: boolean
  }
}

/**
 * Get Twilio credentials from database or environment
 */
async function getTwilioCredentials(): Promise<TwilioCredentials | null> {
  try {
    // TODO: Store Twilio credentials in integration_credentials table per tenant
    // For now, use environment variables for platform-level account
    const accountSid = process.env.TWILIO_ACCOUNT_SID
    const authToken = process.env.TWILIO_AUTH_TOKEN

    if (!accountSid || !authToken) {
      console.error('Twilio credentials not configured')
      return null
    }

    return { accountSid, authToken }
  } catch (error) {
    console.error('Error fetching Twilio credentials:', error)
    return null
  }
}

/**
 * Make authenticated request to Twilio API
 */
async function twilioRequest(
  method: string,
  path: string,
  body?: URLSearchParams
): Promise<any> {
  const credentials = await getTwilioCredentials()
  if (!credentials) {
    throw new Error('Twilio credentials not configured')
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${credentials.accountSid}${path}`
  const auth = Buffer.from(`${credentials.accountSid}:${credentials.authToken}`).toString('base64')

  const response = await fetch(url, {
    method,
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body?.toString(),
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error('Twilio API error:', response.status, errorText)
    throw new Error(`Twilio API error: ${response.status} - ${errorText}`)
  }

  return response.json()
}

/**
 * Search for available phone numbers
 */
export async function searchAvailableNumbers(
  countryCode: string = 'US',
  areaCode?: string,
  limit: number = 10
): Promise<TwilioPhoneNumber[]> {
  try {
    let path = `/AvailablePhoneNumbers/${countryCode}/Local.json?Limit=${limit}`
    if (areaCode) {
      path += `&AreaCode=${areaCode}`
    }

    const data = await twilioRequest('GET', path)
    return (data.available_phone_numbers || []).map((num: any) => ({
      phoneNumber: num.phone_number,
      friendlyName: num.friendly_name,
      sid: num.sid,
      capabilities: {
        voice: num.capabilities?.voice || false,
        sms: num.capabilities?.sms || false,
        mms: num.capabilities?.mms || false,
      },
    }))
  } catch (error: any) {
    console.error('Error searching available numbers:', error)
    throw error
  }
}

/**
 * Purchase a phone number from Twilio
 */
export async function purchasePhoneNumber(
  phoneNumber: string,
  friendlyName?: string
): Promise<{ phoneNumber: string; sid: string }> {
  try {
    const body = new URLSearchParams()
    body.append('PhoneNumber', phoneNumber)
    if (friendlyName) {
      body.append('FriendlyName', friendlyName)
    }

    const data = await twilioRequest('POST', '/IncomingPhoneNumbers.json', body)

    return {
      phoneNumber: data.phone_number,
      sid: data.sid,
    }
  } catch (error: any) {
    console.error('Error purchasing phone number:', error)
    throw error
  }
}

/**
 * Configure webhook URL for a phone number
 */
export async function configurePhoneNumberWebhook(
  phoneNumberSid: string,
  voiceUrl: string,
  voiceMethod: string = 'POST'
): Promise<void> {
  try {
    const body = new URLSearchParams()
    body.append('VoiceUrl', voiceUrl)
    body.append('VoiceMethod', voiceMethod)

    await twilioRequest('POST', `/IncomingPhoneNumbers/${phoneNumberSid}.json`, body)
  } catch (error: any) {
    console.error('Error configuring webhook:', error)
    throw error
  }
}

/**
 * Release a phone number (delete from Twilio account)
 */
export async function releasePhoneNumber(phoneNumberSid: string): Promise<void> {
  try {
    await twilioRequest('DELETE', `/IncomingPhoneNumbers/${phoneNumberSid}.json`)
  } catch (error: any) {
    console.error('Error releasing phone number:', error)
    throw error
  }
}

/**
 * Get phone number details
 */
export async function getPhoneNumber(phoneNumberSid: string): Promise<TwilioPhoneNumber> {
  try {
    const data = await twilioRequest('GET', `/IncomingPhoneNumbers/${phoneNumberSid}.json`)
    return {
      phoneNumber: data.phone_number,
      friendlyName: data.friendly_name,
      sid: data.sid,
      voiceUrl: data.voice_url || undefined,
      voiceMethod: data.voice_method || undefined,
      capabilities: {
        voice: data.capabilities?.voice || false,
        sms: data.capabilities?.sms || false,
        mms: data.capabilities?.mms || false,
      },
    }
  } catch (error: any) {
    console.error('Error getting phone number:', error)
    throw error
  }
}

