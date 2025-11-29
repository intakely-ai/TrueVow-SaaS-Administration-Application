import { NextRequest, NextResponse } from 'next/server'
import { processActiveGTMStrategies } from '@/lib/marketing/gtm/strategyExecution'
import { processPendingOutreachSteps } from '@/lib/marketing/outreach/sequenceAutomation'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/cron/marketing/process-gtm-outreach
 * Cron job to process GTM strategies and outreach sequences
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const results = {
      gtmStrategies: 0,
      outreachSteps: 0
    }

    // Process active GTM strategies
    try {
      results.gtmStrategies = await processActiveGTMStrategies()
    } catch (error) {
      logger.error('[Cron] Error processing GTM strategies:', error)
    }

    // Process pending outreach steps
    try {
      results.outreachSteps = await processPendingOutreachSteps()
    } catch (error) {
      logger.error('[Cron] Error processing outreach steps:', error)
    }

    return NextResponse.json({
      success: true,
      processed: results
    })
  } catch (error: any) {
    logger.error('Error in GTM/outreach cron job:', error)
    return NextResponse.json(
      { error: 'Failed to process GTM/outreach', details: error.message },
      { status: 500 }
    )
  }
}

