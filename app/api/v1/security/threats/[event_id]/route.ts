/**
 * GET /api/v1/security/threats/[event_id]
 * Get a single threat event by ID
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: { event_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    // TODO: Add proper role check

    const { data: threat, error } = await adminSupabase
      .from('security_llm_threat_events')
      .select('*')
      .eq('event_id', params.event_id)
      .single()

    if (error || !threat) {
      return NextResponse.json({ error: 'Threat not found' }, { status: 404 })
    }

    return NextResponse.json({ threat })
  } catch (error: any) {
    logger.error('Error fetching threat:', error)
    return NextResponse.json(
      { error: 'Failed to fetch threat', details: error.message },
      { status: 500 }
    )
  }
}

