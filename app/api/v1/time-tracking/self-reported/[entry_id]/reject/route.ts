import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { rejectSelfReportedTime } from '@/lib/security/timeTracking/selfReported'

/**
 * POST /api/v1/time-tracking/self-reported/[entry_id]/reject
 * Reject a self-reported time entry
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { entry_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has permission to reject (admin/manager)
    const { data: adminUser } = await supabase
      .from('system_admin_users')
      .select('role')
      .eq('admin_id', user.id)
      .single()

    if (!adminUser || !['admin', 'manager'].includes(adminUser.role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins/managers can reject' }, { status: 403 })
    }

    const body = await request.json()
    const { rejectionReason } = body

    if (!rejectionReason) {
      return NextResponse.json({ error: 'Missing required field: rejectionReason' }, { status: 400 })
    }

    const entry = await rejectSelfReportedTime(params.entry_id, user.id, rejectionReason)

    if (!entry) {
      return NextResponse.json({ error: 'Failed to reject entry' }, { status: 500 })
    }

    return NextResponse.json({ entry })
  } catch (error: any) {
    console.error('Error rejecting self-reported time:', error)
    return NextResponse.json(
      { error: 'Failed to reject entry', details: error.message },
      { status: 500 }
    )
  }
}

