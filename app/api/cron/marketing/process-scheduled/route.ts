import { NextRequest, NextResponse } from 'next/server'
import { processScheduledEmailCampaigns } from '@/lib/marketing/channels/emailAutomation'
import { processScheduledSMSCampaigns } from '@/lib/marketing/channels/smsAutomation'
import { processScheduledWhatsAppCampaigns } from '@/lib/marketing/channels/whatsappAutomation'
import { processPendingSequenceSteps } from '@/lib/marketing/automation/welcomeSequences'
import { checkNoResponseTimeouts } from '@/lib/marketing/automation/responseBranching'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/cron/marketing/process-scheduled
 * Cron job to process scheduled campaigns and sequences
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const results = {
      emailCampaigns: 0,
      smsCampaigns: 0,
      whatsappCampaigns: 0,
      sequenceSteps: 0,
      noResponseTimeouts: 0
    }

    // Process scheduled email campaigns
    try {
      results.emailCampaigns = await processScheduledEmailCampaigns()
    } catch (error) {
      logger.error('[Cron] Error processing email campaigns:', error)
    }

    // Process scheduled SMS campaigns
    try {
      results.smsCampaigns = await processScheduledSMSCampaigns()
    } catch (error) {
      logger.error('[Cron] Error processing SMS campaigns:', error)
    }

    // Process scheduled WhatsApp campaigns
    try {
      results.whatsappCampaigns = await processScheduledWhatsAppCampaigns()
    } catch (error) {
      logger.error('[Cron] Error processing WhatsApp campaigns:', error)
    }

    // Process pending sequence steps
    try {
      results.sequenceSteps = await processPendingSequenceSteps()
    } catch (error) {
      logger.error('[Cron] Error processing sequence steps:', error)
    }

    // Check no-response timeouts
    try {
      results.noResponseTimeouts = await checkNoResponseTimeouts()
    } catch (error) {
      logger.error('[Cron] Error checking timeouts:', error)
    }

    return NextResponse.json({
      success: true,
      processed: results
    })
  } catch (error: any) {
    logger.error('Error in marketing cron job:', error)
    return NextResponse.json(
      { error: 'Failed to process scheduled items', details: error.message },
      { status: 500 }
    )
  }
}

