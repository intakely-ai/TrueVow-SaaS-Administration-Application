import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/sales/pipeline/cycle/[lead_id]
 * Get cycle tracking for a lead
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { lead_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get cycle tracking
    const { data: cycle, error: cycleError } = await adminSupabase
      .from('sales_cycle_tracking')
      .select(`
        *,
        sales_pipeline_stages:current_stage_id (
          stage_id,
          stage_name,
          stage_code,
          expected_duration_days
        ),
        leads:lead_id (
          lead_id,
          firm_name,
          pipeline_stage
        )
      `)
      .eq('lead_id', params.lead_id)
      .single()

    if (cycleError && cycleError.code !== 'PGRST116') {
      logger.error('Error fetching cycle tracking:', cycleError)
      return NextResponse.json({ error: cycleError.message }, { status: 500 })
    }

    // Calculate stage duration if not set
    if (cycle && cycle.entered_stage_at) {
      const enteredDate = new Date(cycle.entered_stage_at)
      const now = new Date()
      const durationDays = Math.floor((now.getTime() - enteredDate.getTime()) / (1000 * 60 * 60 * 24))

      // Update duration if different
      if (cycle.stage_duration_days !== durationDays) {
        await adminSupabase
          .from('sales_cycle_tracking')
          .update({ stage_duration_days: durationDays })
          .eq('cycle_id', cycle.cycle_id)

        cycle.stage_duration_days = durationDays
      }

      // Check if stuck
      const expectedDays = (cycle.sales_pipeline_stages as any)?.expected_duration_days
      if (expectedDays && durationDays > expectedDays) {
        await adminSupabase
          .from('sales_cycle_tracking')
          .update({ is_stuck: true })
          .eq('cycle_id', cycle.cycle_id)

        cycle.is_stuck = true
      }
    }

    return NextResponse.json({ cycle: cycle || null })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/pipeline/cycle/[lead_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

