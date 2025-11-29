import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { detectDuplicates, mergeDuplicates } from '@/lib/marketing/automation/duplicateDetection'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/leads/[lead_id]/duplicates
 * Detect duplicates for a lead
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
    const duplicates = await detectDuplicates(lead_id)

    return NextResponse.json({
      duplicates,
      count: duplicates.length
    })
  } catch (error: any) {
    logger.error('Error detecting duplicates:', error)
    return NextResponse.json(
      { error: 'Failed to detect duplicates', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/leads/[lead_id]/duplicates/merge
 * Merge duplicate leads
 */
const bodySchema = z.object({
  // Basic validation - refine as needed
});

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
    const body = await request.json()
    const { duplicateLeadIds, mergeStrategy } = body

    if (!duplicateLeadIds || !Array.isArray(duplicateLeadIds)) {
      return NextResponse.json(
        { error: 'duplicateLeadIds array required' },
        { status: 400 }
      )
    }

    await mergeDuplicates(lead_id, duplicateLeadIds, mergeStrategy || 'master_wins')

    return NextResponse.json({
      success: true,
      message: 'Duplicates merged successfully'
    })
  } catch (error: any) {
    logger.error('Error merging duplicates:', error)
    return NextResponse.json(
      { error: 'Failed to merge duplicates', details: error.message },
      { status: 500 }
    )
  }
}

