import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/sales/pipeline/stuck
 * Get leads that are stuck in their current stage
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get all cycle tracking records
    const { data: cycles, error: cyclesError } = await adminSupabase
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
          contact_name,
          contact_email,
          pipeline_stage,
          owner_id
        )
      `)

    if (cyclesError) {
      logger.error('Error fetching cycle tracking:', cyclesError)
      return NextResponse.json({ error: cyclesError.message }, { status: 500 })
    }

    // Calculate stuck leads
    const now = new Date()
    const stuckLeads = []

    for (const cycle of cycles || []) {
      if (!cycle.entered_stage_at) continue

      const enteredDate = new Date(cycle.entered_stage_at)
      const durationDays = Math.floor((now.getTime() - enteredDate.getTime()) / (1000 * 60 * 60 * 24))
      const expectedDays = (cycle.sales_pipeline_stages as any)?.expected_duration_days

      // Update duration
      if (cycle.stage_duration_days !== durationDays) {
        await adminSupabase
          .from('sales_cycle_tracking')
          .update({ stage_duration_days: durationDays })
          .eq('cycle_id', cycle.cycle_id)
      }

      // Check if stuck
      if (expectedDays && durationDays > expectedDays) {
        stuckLeads.push({
          ...cycle,
          stage_duration_days: durationDays,
          days_overdue: durationDays - expectedDays
        })

        // Update is_stuck flag
        if (!cycle.is_stuck) {
          await adminSupabase
            .from('sales_cycle_tracking')
            .update({ is_stuck: true })
            .eq('cycle_id', cycle.cycle_id)
        }
      }
    }

    return NextResponse.json({
      stuck_leads: stuckLeads,
      count: stuckLeads.length
    })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/pipeline/stuck:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

