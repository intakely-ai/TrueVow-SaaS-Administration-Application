import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { executeGTMStrategy } from '@/lib/marketing/gtm/strategyExecution'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';

/**
 * POST /api/v1/marketing/gtm/strategies/[strategy_id]/execute
 * Execute a GTM strategy
 */
export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { strategy_id: string } }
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

    const { strategy_id } = params
    const result = await executeGTMStrategy(strategy_id)

    return NextResponse.json({
      success: true,
      result
    })
  } catch (error: any) {
    logger.error('Error executing GTM strategy:', error)
    return NextResponse.json(
      { error: 'Failed to execute strategy', details: error.message },
      { status: 500 }
    )
  }
}

