/**
 * POST /api/cron/security/process-remediation
 * 
 * Cron job to process pending remediation actions
 * Should run every minute
 */

import { NextRequest, NextResponse } from 'next/server'
import { processThreatRemediation } from '@/lib/security/remediation/automatedActions'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

export async function POST(request: NextRequest) {
  try {
    // Verify cron secret (if configured)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get recent threat events that haven't been processed
    const { data: threatEvents, error: fetchError } = await adminSupabase
      .from('security_llm_threat_events')
      .select('event_id')
      .eq('blocked', true)
      .gte('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()) // Last 5 minutes
      .order('created_at', { ascending: false })
      .limit(100)

    if (fetchError) {
      logger.error('Error fetching threat events:', fetchError)
      return NextResponse.json({ error: fetchError.message }, { status: 500 })
    }

    // Check which events already have remediation actions
    const processedEvents = new Set<string>()
    
    if (threatEvents && threatEvents.length > 0) {
      const eventIds = threatEvents.map(e => e.event_id)
      const { data: existingActions } = await adminSupabase
        .from('security_llm_remediation_actions')
        .select('threat_event_id')
        .in('threat_event_id', eventIds)

      existingActions?.forEach(action => {
        processedEvents.add(action.threat_event_id)
      })
    }

    // Process unprocessed events
    const results = []
    for (const event of threatEvents || []) {
      if (!processedEvents.has(event.event_id)) {
        try {
          const actions = await processThreatRemediation(event.event_id)
          results.push({
            eventId: event.event_id,
            actionsExecuted: actions.length,
            actions: actions.map(a => ({
              type: a.actionType,
              status: a.status
            }))
          })
        } catch (error: any) {
          logger.error(`Error processing remediation for event ${event.event_id}:`, { error })
          results.push({
            eventId: event.event_id,
            error: error.message
          })
        }
      }
    }

    return NextResponse.json({
      processed: results.length,
      results
    })
  } catch (error: any) {
    logger.error('Error in remediation cron job:', error)
    return NextResponse.json(
      { error: 'Failed to process remediation', details: error.message },
      { status: 500 }
    )
  }
}

