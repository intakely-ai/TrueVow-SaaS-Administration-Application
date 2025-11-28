import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { createOutcome, getUserOutcomes, getAtRiskOutcomes } from '@/lib/security/timeTracking/outcomeTracking'

/**
 * GET /api/v1/time-tracking/outcomes
 * Get all outcomes for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const atRisk = searchParams.get('at_risk') === 'true'

    let outcomes
    if (atRisk) {
      outcomes = await getAtRiskOutcomes(user.id)
    } else {
      outcomes = await getUserOutcomes(user.id, status || undefined, priority || undefined)
    }

    return NextResponse.json({ outcomes })
  } catch (error: any) {
    console.error('Error getting outcomes:', error)
    return NextResponse.json(
      { error: 'Failed to get outcomes', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/time-tracking/outcomes
 * Create a new outcome to track
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      outcomeType,
      outcomeTitle,
      outcomeDescription,
      targetValue,
      windowStartDate,
      windowEndDate,
      deadlineAt,
      priority,
      relatedTenantId,
      relatedTicketId,
      relatedProjectId,
      tags
    } = body

    if (!outcomeType || !outcomeTitle || !windowStartDate || !windowEndDate) {
      return NextResponse.json(
        { error: 'Missing required fields: outcomeType, outcomeTitle, windowStartDate, windowEndDate' },
        { status: 400 }
      )
    }

    const outcome = await createOutcome(user.id, {
      outcomeType,
      outcomeTitle,
      outcomeDescription,
      targetValue,
      windowStartDate,
      windowEndDate,
      deadlineAt,
      priority,
      relatedTenantId,
      relatedTicketId,
      relatedProjectId,
      tags
    })

    if (!outcome) {
      return NextResponse.json({ error: 'Failed to create outcome' }, { status: 500 })
    }

    return NextResponse.json({ outcome }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating outcome:', error)
    return NextResponse.json(
      { error: 'Failed to create outcome', details: error.message },
      { status: 500 }
    )
  }
}

