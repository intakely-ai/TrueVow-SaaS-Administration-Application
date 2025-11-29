import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/sales/pipeline/stages
 * Get all pipeline stages
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('sales_pipeline_stages')
      .select('*')
      .order('display_order', { ascending: true })

    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching pipeline stages:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ stages: data || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/pipeline/stages:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/sales/pipeline/stages
 * Create new pipeline stage
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      stage_name,
      stage_code,
      display_order,
      is_terminal = false,
      expected_duration_days,
      auto_advance_rules,
      required_actions
    } = body

    if (!stage_name || !stage_code || display_order === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: stage_name, stage_code, display_order' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_pipeline_stages')
      .insert({
        stage_name,
        stage_code,
        display_order,
        is_terminal,
        expected_duration_days,
        auto_advance_rules,
        required_actions
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating pipeline stage:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ stage: data }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/pipeline/stages:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

