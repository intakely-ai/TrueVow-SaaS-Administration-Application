import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { approveSelfReportedTime } from '@/lib/security/timeTracking/selfReported'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';

/**
 * POST /api/v1/time-tracking/self-reported/[entry_id]/approve
 * Approve a self-reported time entry
 */
export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { entry_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to approve (admin/manager)
    const { data: adminUser } = await supabase
      .from('system_admin_users')
      .select('role')
      .eq('admin_id', user.id)
      .single()

    if (!adminUser || !['admin', 'manager'].includes(adminUser.role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins/managers can approve' }, { status: 403 })
    }

    const entry = await approveSelfReportedTime(params.entry_id, user.id)

    if (!entry) {
      return NextResponse.json({ error: 'Failed to approve entry' }, { status: 500 })
    }

    return NextResponse.json({ entry })
  } catch (error: any) {
    logger.error('Error approving self-reported time:', error)
    return NextResponse.json(
      { error: 'Failed to approve entry', details: error.message },
      { status: 500 }
    )
  }
}

