import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';

/**
 * DELETE /api/v1/tasks/[task_id]/dependencies/[dependency_id]
 * Remove a dependency from a task
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { task_id: string; dependency_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const dependencyId = params.dependency_id

    const { error } = await adminSupabase
      .from('system_task_dependencies')
      .delete()
      .eq('dependency_id', dependencyId)

    if (error) {
      logger.error('Error deleting dependency:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error in DELETE dependency:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

