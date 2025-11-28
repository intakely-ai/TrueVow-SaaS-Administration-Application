import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { updateOutcomeProgress } from '@/lib/security/timeTracking/outcomeTracking'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * GET /api/v1/time-tracking/outcomes/[outcome_id]
 * Get a specific outcome
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { outcome_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await adminSupabase
      .from('system_outcome_tracking')
      .select('*')
      .eq('outcome_id', params.outcome_id)
      .eq('user_id', user.id)
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Outcome not found' }, { status: 404 })
    }

    return NextResponse.json({ outcome: data })
  } catch (error: any) {
    console.error('Error getting outcome:', error)
    return NextResponse.json(
      { error: 'Failed to get outcome', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/v1/time-tracking/outcomes/[outcome_id]
 * Update outcome progress or details
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { outcome_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { currentValue, targetValue, status, priority, deadlineAt } = body

    // Update progress if currentValue provided
    if (currentValue !== undefined) {
      const outcome = await updateOutcomeProgress(params.outcome_id, currentValue)
      if (!outcome) {
        return NextResponse.json({ error: 'Failed to update outcome progress' }, { status: 500 })
      }
      return NextResponse.json({ outcome })
    }

    // Update other fields
    const updates: any = {}
    if (targetValue !== undefined) updates.target_value = targetValue
    if (status !== undefined) updates.status = status
    if (priority !== undefined) updates.priority = priority
    if (deadlineAt !== undefined) updates.deadline_at = deadlineAt
    updates.updated_at = new Date().toISOString()

    const { data, error } = await adminSupabase
      .from('system_outcome_tracking')
      .update(updates)
      .eq('outcome_id', params.outcome_id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Failed to update outcome' }, { status: 500 })
    }

    return NextResponse.json({ outcome: data })
  } catch (error: any) {
    console.error('Error updating outcome:', error)
    return NextResponse.json(
      { error: 'Failed to update outcome', details: error.message },
      { status: 500 }
    )
  }
}

