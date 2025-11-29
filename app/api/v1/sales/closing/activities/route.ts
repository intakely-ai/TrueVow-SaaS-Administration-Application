import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/sales/closing/activities
 * Create a closing activity
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      lead_id,
      activity_type,
      scheduled_at,
      closing_value,
      notes
    } = body

    if (!lead_id || !activity_type) {
      return NextResponse.json(
        { error: 'Missing required fields: lead_id, activity_type' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('sales_closing_activities')
      .insert({
        lead_id,
        activity_type,
        scheduled_at,
        closing_value,
        notes,
        activity_status: 'pending'
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating closing activity:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ activity: data }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/closing/activities:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

