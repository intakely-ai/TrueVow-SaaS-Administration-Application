/**
 * WhatsApp Campaign Automation Engine
 * 
 * Executes WhatsApp campaigns and sequences
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface WhatsAppCampaignConfig {
  campaignId: string
  message: string
  mediaUrl?: string
  scheduledAt?: Date
  recipients: Array<{
    leadId?: string
    phone: string
    name?: string
    variables?: Record<string, string>
  }>
}

export interface WhatsAppDeliveryResult {
  messageId: string
  recipient: string
  status: 'sent' | 'delivered' | 'read' | 'failed'
  deliveredAt?: Date
  readAt?: Date
  error?: string
}

/**
 * Execute WhatsApp campaign
 */
export async function executeWhatsAppCampaign(config: WhatsAppCampaignConfig): Promise<WhatsAppDeliveryResult[]> {
  const results: WhatsAppDeliveryResult[] = []

  try {
    // Update campaign status
    await adminSupabase
      .from('marketing_whatsapp_campaigns')
      .update({
        status: 'sending',
        sent_at: new Date().toISOString()
      })
      .eq('campaign_id', config.campaignId)

    // Send messages to each recipient
    for (const recipient of config.recipients) {
      try {
        const result = await sendWhatsAppMessage({
          to: recipient.phone,
          message: config.message,
          mediaUrl: config.mediaUrl,
          variables: recipient.variables
        })

        results.push({
          messageId: result.messageId,
          recipient: recipient.phone,
          status: result.status,
          deliveredAt: result.deliveredAt,
          readAt: result.readAt,
          error: result.error
        })

        // Track delivery
        await trackWhatsAppDelivery(config.campaignId, recipient.leadId, recipient.phone, result)
      } catch (error: any) {
        results.push({
          messageId: '',
          recipient: recipient.phone,
          status: 'failed',
          error: error.message
        })
      }
    }

    // Update campaign with final stats
    await updateCampaignStats(config.campaignId, results)

    return results
  } catch (error: any) {
    console.error('[WhatsApp Automation] Error executing campaign:', error)
    throw error
  }
}

/**
 * Send individual WhatsApp message
 */
async function sendWhatsAppMessage(params: {
  to: string
  message: string
  mediaUrl?: string
  variables?: Record<string, string>
}): Promise<{
  messageId: string
  status: 'sent' | 'delivered' | 'read' | 'failed'
  deliveredAt?: Date
  readAt?: Date
  error?: string
}> {
  // TODO: Integrate with WhatsApp Business API (Twilio, Meta, etc.)
  // For now, simulate WhatsApp sending
  
  try {
    // Replace variables in message
    let message = params.message
    if (params.variables) {
      for (const [key, value] of Object.entries(params.variables)) {
        const placeholder = `{{${key}}}`
        message = message.replace(new RegExp(placeholder, 'g'), value)
      }
    }

    // Simulate WhatsApp sending
    console.log(`[WhatsApp Automation] Sending WhatsApp to ${params.to}: ${message.substring(0, 50)}...`)

    // Create message record
    const messageId = crypto.randomUUID()

    // Simulate delivery and read
    const deliveredAt = new Date()
    const readAt = new Date(deliveredAt.getTime() + 5 * 60 * 1000) // Read 5 minutes after delivery

    return {
      messageId,
      status: 'read',
      deliveredAt,
      readAt
    }
  } catch (error: any) {
    return {
      messageId: '',
      status: 'failed',
      error: error.message
    }
  }
}

/**
 * Track WhatsApp delivery
 */
async function trackWhatsAppDelivery(
  campaignId: string,
  leadId: string | undefined,
  phone: string,
  result: {
    messageId: string
    status: string
    deliveredAt?: Date
    readAt?: Date
    error?: string
  }
): Promise<void> {
  try {
    await adminSupabase
      .from('marketing_whatsapp_campaigns')
      .update({
        delivered_count: adminSupabase.raw('delivered_count + 1')
      })
      .eq('campaign_id', campaignId)

    if (result.status === 'read') {
      await adminSupabase
        .from('marketing_whatsapp_campaigns')
        .update({
          read_count: adminSupabase.raw('read_count + 1')
        })
        .eq('campaign_id', campaignId)
    }

    if (result.status === 'failed') {
      await adminSupabase
        .from('marketing_whatsapp_campaigns')
        .update({
          failed_count: adminSupabase.raw('failed_count + 1')
        })
        .eq('campaign_id', campaignId)
    }
  } catch (error) {
    console.error('[WhatsApp Automation] Error tracking delivery:', error)
  }
}

/**
 * Update campaign statistics
 */
async function updateCampaignStats(
  campaignId: string,
  results: WhatsAppDeliveryResult[]
): Promise<void> {
  try {
    const total = results.length
    const delivered = results.filter(r => r.status === 'delivered' || r.status === 'read').length
    const read = results.filter(r => r.status === 'read').length
    const failed = results.filter(r => r.status === 'failed').length

    const deliveryRate = total > 0 ? (delivered / total) * 100 : 0
    const readRate = delivered > 0 ? (read / delivered) * 100 : 0

    await adminSupabase
      .from('marketing_whatsapp_campaigns')
      .update({
        status: 'sent',
        total_recipients: total,
        delivered_count: delivered,
        read_count: read,
        failed_count: failed,
        delivery_rate: deliveryRate,
        read_rate: readRate
      })
      .eq('campaign_id', campaignId)
  } catch (error) {
    console.error('[WhatsApp Automation] Error updating stats:', error)
  }
}

/**
 * Process scheduled WhatsApp campaigns (cron job)
 */
export async function processScheduledWhatsAppCampaigns(): Promise<number> {
  try {
    const now = new Date()

    const { data: campaigns, error } = await adminSupabase
      .from('marketing_whatsapp_campaigns')
      .select('*')
      .eq('status', 'scheduled')
      .lte('scheduled_at', now.toISOString())

    if (error || !campaigns || campaigns.length === 0) {
      return 0
    }

    let processed = 0

    for (const campaign of campaigns) {
      try {
        // Get recipients (would need to query based on campaign targeting)
        const recipients: Array<{ phone: string; leadId?: string; name?: string }> = []

        await executeWhatsAppCampaign({
          campaignId: campaign.campaign_id,
          message: campaign.message_text,
          mediaUrl: campaign.media_url || undefined,
          recipients
        })

        processed++
      } catch (error) {
        console.error(`[WhatsApp Automation] Error processing campaign ${campaign.campaign_id}:`, error)
      }
    }

    return processed
  } catch (error) {
    console.error('[WhatsApp Automation] Error processing scheduled campaigns:', error)
    throw error
  }
}

