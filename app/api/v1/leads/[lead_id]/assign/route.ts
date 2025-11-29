import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { autoAssignLead, reassignLead } from '@/lib/marketing/automation/autoAssignment'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/leads/[lead_id]/assign
 * Auto-assign or reassign a lead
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
    const { repId, reason } = body

    let result
    if (repId) {
      // Manual reassignment
      await reassignLead(lead_id, repId, reason || 'Manual reassignment')
      result = {
        assignedTo: repId,
        assignmentMethod: 'manual'
      }
    } else {
      // Auto-assignment
      result = await autoAssignLead(lead_id)
    }

    return NextResponse.json({
      success: true,
      assignment: result
    })
  } catch (error: any) {
    logger.error('Error assigning lead:', error)
    return NextResponse.json(
      { error: 'Failed to assign lead', details: error.message },
      { status: 500 }
    )
  }
}

