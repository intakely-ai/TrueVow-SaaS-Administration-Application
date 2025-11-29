import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { calculateLeadScore, getLeadScore } from '@/lib/marketing/automation/leadScoring'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';

/**
 * GET /api/v1/leads/[lead_id]/score
 * Get lead score
 */
export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { lead_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { lead_id } = params
    const score = await getLeadScore(lead_id)

    if (!score) {
      return NextResponse.json({ error: 'Score not found' }, { status: 404 })
    }

    return NextResponse.json({ score })
  } catch (error: any) {
    logger.error('Error getting lead score:', error)
    return NextResponse.json(
      { error: 'Failed to get lead score', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/leads/[lead_id]/score
 * Calculate/recalculate lead score
 */
export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { lead_id: string } }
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

    const { lead_id } = params
    const score = await calculateLeadScore(lead_id)

    return NextResponse.json({
      success: true,
      score
    })
  } catch (error: any) {
    logger.error('Error calculating lead score:', error)
    return NextResponse.json(
      { error: 'Failed to calculate lead score', details: error.message },
      { status: 500 }
    )
  }
}

