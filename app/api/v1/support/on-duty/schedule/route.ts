import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/on-duty/schedule
 * Get on-duty schedule for CS reps
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0]
    const userId = searchParams.get('user_id')

    let query = adminSupabase
      .from('support_on_duty_schedule')
      .select(`
        *,
        user:user_id (
          admin_id,
          first_name,
          last_name,
          email
        )
      `)
      .eq('schedule_date', date)

    if (userId) {
      query = query.eq('user_id', userId)
    }

    const { data: schedules, error } = await query

    if (error) {
      logger.error('Error fetching on-duty schedule:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ schedules: schedules || [] })
  } catch (error: any) {
    logger.error('Error fetching on-duty schedule:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/on-duty/schedule
 * Create or update on-duty schedule
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to manage schedules' }, { status: 403 })
    }

    const body = await request.json()
    const { user_id, schedule_date, shift_start, shift_end, timezone, is_on_duty, is_available, max_tickets } = body

    if (!user_id || !schedule_date || !shift_start || !shift_end) {
      return NextResponse.json({ error: 'Missing required fields: user_id, schedule_date, shift_start, shift_end' }, { status: 400 })
    }

    const { data: schedule, error } = await adminSupabase
      .from('support_on_duty_schedule')
      .upsert({
        user_id,
        schedule_date,
        shift_start,
        shift_end,
        timezone: timezone || 'UTC',
        is_on_duty: is_on_duty !== false,
        is_available: is_available !== false,
        max_tickets: max_tickets || 10,
      }, {
        onConflict: 'user_id,schedule_date',
      })
      .select()
      .single()

    if (error) {
      logger.error('Error saving schedule:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ schedule }, { status: 201 })
  } catch (error: any) {
    logger.error('Error saving schedule:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

