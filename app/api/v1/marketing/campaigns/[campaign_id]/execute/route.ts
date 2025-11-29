import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { executeEmailCampaign } from '@/lib/marketing/channels/emailAutomation'
import { executeSMSCampaign } from '@/lib/marketing/channels/smsAutomation'
import { executeWhatsAppCampaign } from '@/lib/marketing/channels/whatsappAutomation'
import { executeMultiChannelCampaign } from '@/lib/marketing/channels/multiChannelOrchestrator'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/marketing/campaigns/[campaign_id]/execute
 * Execute a marketing campaign
 */
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { campaign_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const { data: adminUser } = await supabase
      .from('system_admin_users')
      .select('role')
      .eq('admin_id', user.id)
      .single()

    if (!adminUser || !['admin', 'manager'].includes(adminUser.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { campaign_id } = params
    const body = await request.json()

    // Get campaign
    const { data: campaign, error: campaignError } = await adminSupabase
      .from('marketing_campaigns')
      .select('*')
      .eq('campaign_id', campaign_id)
      .single()

    if (campaignError || !campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Determine channel type and execute
    const channelType = body.channelType || campaign.target_channels?.[0] || 'email'

    let result
    switch (channelType) {
      case 'email':
        const { data: emailCampaign } = await adminSupabase
          .from('marketing_email_campaigns')
          .select('*')
          .eq('campaign_id', campaign_id)
          .single()

        if (!emailCampaign) {
          return NextResponse.json({ error: 'Email campaign not found' }, { status: 404 })
        }

        result = await executeEmailCampaign({
          campaignId: campaign_id,
          subject: emailCampaign.subject_line,
          fromEmail: emailCampaign.from_email,
          fromName: emailCampaign.from_name,
          recipients: body.recipients || []
        })
        break

      case 'sms':
        const { data: smsCampaign } = await adminSupabase
          .from('marketing_sms_campaigns')
          .select('*')
          .eq('campaign_id', campaign_id)
          .single()

        if (!smsCampaign) {
          return NextResponse.json({ error: 'SMS campaign not found' }, { status: 404 })
        }

        result = await executeSMSCampaign({
          campaignId: campaign_id,
          message: smsCampaign.message_text,
          recipients: body.recipients || []
        })
        break

      case 'whatsapp':
        const { data: whatsappCampaign } = await adminSupabase
          .from('marketing_whatsapp_campaigns')
          .select('*')
          .eq('campaign_id', campaign_id)
          .single()

        if (!whatsappCampaign) {
          return NextResponse.json({ error: 'WhatsApp campaign not found' }, { status: 404 })
        }

        result = await executeWhatsAppCampaign({
          campaignId: campaign_id,
          message: whatsappCampaign.message_text,
          mediaUrl: whatsappCampaign.media_url || undefined,
          recipients: body.recipients || []
        })
        break

      case 'multi_channel':
        result = await executeMultiChannelCampaign(body.multiChannelCampaign)
        break

      default:
        return NextResponse.json({ error: 'Invalid channel type' }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      result
    })
  } catch (error: any) {
    logger.error('Error executing campaign:', error)
    return NextResponse.json(
      { error: 'Failed to execute campaign', details: error.message },
      { status: 500 }
    )
  }
}

