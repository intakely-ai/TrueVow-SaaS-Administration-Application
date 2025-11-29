import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/sales/llm/performance
 * Get LLM agent performance metrics
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const agentId = searchParams.get('agent_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    let query = adminSupabase
      .from('sales_llm_performance')
      .select(`
        *,
        sales_llm_agents:agent_id (
          agent_id,
          agent_name,
          agent_type
        )
      `)
      .order('date', { ascending: false })

    if (agentId) {
      query = query.eq('agent_id', agentId)
    }
    if (startDate) {
      query = query.gte('date', startDate)
    }
    if (endDate) {
      query = query.lte('date', endDate)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching LLM performance:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Calculate totals
    const totals = (data || []).reduce((acc, perf) => ({
      conversations_started: acc.conversations_started + (perf.conversations_started || 0),
      conversations_completed: acc.conversations_completed + (perf.conversations_completed || 0),
      qualifications_achieved: acc.qualifications_achieved + (perf.qualifications_achieved || 0),
      conversions_achieved: acc.conversions_achieved + (perf.conversions_achieved || 0),
      total_tokens_used: acc.total_tokens_used + (perf.total_tokens_used || 0),
      total_cost: acc.total_cost + parseFloat(perf.total_cost?.toString() || '0')
    }), {
      conversations_started: 0,
      conversations_completed: 0,
      qualifications_achieved: 0,
      conversions_achieved: 0,
      total_tokens_used: 0,
      total_cost: 0
    })

    return NextResponse.json({
      performance: data || [],
      totals
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/llm/performance:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

