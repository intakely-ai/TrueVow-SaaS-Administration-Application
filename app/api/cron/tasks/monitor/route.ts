import { NextRequest, NextResponse } from 'next/server'
import { monitorTasks } from '@/lib/tasks/monitoringAgent'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/cron/tasks/monitor
 * Cron job to monitor tasks and escalate those needing attention
 * Should run every hour
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret if needed
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await monitorTasks()

    return NextResponse.json({ success: true, message: 'Task monitoring complete' })
  } catch (error: any) {
    logger.error('Error monitoring tasks:', error)
    return NextResponse.json(
      { error: 'Failed to monitor tasks', details: error.message },
      { status: 500 }
    )
  }
}

