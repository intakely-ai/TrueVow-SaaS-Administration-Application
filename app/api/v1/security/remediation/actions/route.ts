/**
 * GET /api/v1/security/remediation/actions
 * Get remediation actions
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { getRemediationActions } from '@/lib/security/remediation/automatedActions'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    // TODO: Add proper role check

    const searchParams = request.nextUrl.searchParams
    const threatEventId = searchParams.get('threat_event_id')
    const limit = parseInt(searchParams.get('limit') || '50')

    let query = adminSupabase
      .from('security_llm_remediation_actions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (threatEventId) {
      query = query.eq('threat_event_id', threatEventId)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const actions = (data || []).map(action => ({
      actionId: action.action_id,
      threatEventId: action.threat_event_id,
      actionType: action.action_type,
      status: action.status,
      parameters: action.parameters,
      executedAt: action.executed_at,
      result: action.result,
      error: action.error,
      createdAt: action.created_at
    }))

    return NextResponse.json({ actions })
  } catch (error: any) {
    logger.error('Error fetching remediation actions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch remediation actions', details: error.message },
      { status: 500 }
    )
  }
}

