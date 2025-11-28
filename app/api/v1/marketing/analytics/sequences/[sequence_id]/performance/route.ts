import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabaseServer'
import { getSequencePerformance } from '@/lib/marketing/analytics/sequencePerformance'

/**
 * GET /api/v1/marketing/analytics/sequences/[sequence_id]/performance
 * Get sequence performance metrics
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { sequence_id: string } }
) {
  try {
    const supabase = createServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { sequence_id } = params
    const performance = await getSequencePerformance(sequence_id)

    if (!performance) {
      return NextResponse.json({ error: 'Sequence not found' }, { status: 404 })
    }

    return NextResponse.json({ performance })
  } catch (error: any) {
    console.error('Error getting sequence performance:', error)
    return NextResponse.json(
      { error: 'Failed to get performance', details: error.message },
      { status: 500 }
    )
  }
}

