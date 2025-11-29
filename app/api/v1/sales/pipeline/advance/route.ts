import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/sales/pipeline/advance
 * Advance a lead to the next pipeline stage
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { lead_id, to_stage_id, reason } = body

    if (!lead_id || !to_stage_id) {
      return NextResponse.json(
        { error: 'Missing required fields: lead_id, to_stage_id' },
        { status: 400 }
      )
    }

    // Verify lead exists
    const { data: lead, error: leadError } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', lead_id)
      .single()

    if (leadError || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    // Verify target stage exists
    const { data: targetStage, error: stageError } = await adminSupabase
      .from('sales_pipeline_stages')
      .select('*')
      .eq('stage_id', to_stage_id)
      .single()

    if (stageError || !targetStage) {
      return NextResponse.json({ error: 'Target stage not found' }, { status: 404 })
    }

    // Get or create cycle tracking
    let { data: cycle, error: cycleError } = await adminSupabase
      .from('sales_cycle_tracking')
      .select('*')
      .eq('lead_id', lead_id)
      .single()

    const now = new Date().toISOString()
    const transition = {
      from: cycle?.current_stage_id || null,
      to: to_stage_id,
      at: now,
      reason: reason || null,
      advanced_by: user.id
    }

    const stageTransitions = cycle?.stage_transitions || []
    stageTransitions.push(transition)

    if (cycle) {
      // Update existing cycle
      const { data: updatedCycle, error: updateError } = await adminSupabase
        .from('sales_cycle_tracking')
        .update({
          current_stage_id: to_stage_id,
          entered_stage_at: now,
          stage_duration_days: 0,
          is_stuck: false,
          stage_transitions: stageTransitions,
          updated_at: now
        })
        .eq('cycle_id', cycle.cycle_id)
        .select()
        .single()

      if (updateError) {
        logger.error('Error updating cycle tracking:', updateError)
        return NextResponse.json({ error: updateError.message }, { status: 500 })
      }

      cycle = updatedCycle
    } else {
      // Create new cycle tracking
      const { data: newCycle, error: createError } = await adminSupabase
        .from('sales_cycle_tracking')
        .insert({
          lead_id,
          current_stage_id: to_stage_id,
          entered_stage_at: now,
          stage_duration_days: 0,
          stage_transitions: [transition],
          total_cycle_days: 0
        })
        .select()
        .single()

      if (createError) {
        logger.error('Error creating cycle tracking:', createError)
        return NextResponse.json({ error: createError.message }, { status: 500 })
      }

      cycle = newCycle
    }

    // Update lead pipeline stage
    await adminSupabase
      .from('sales_leads')
      .update({
        pipeline_stage: targetStage.stage_code,
        updated_at: now,
        updated_by: user.id
      })
      .eq('lead_id', lead_id)

    return NextResponse.json({
      cycle,
      message: `Lead advanced to ${targetStage.stage_name}`
    })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/pipeline/advance:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

