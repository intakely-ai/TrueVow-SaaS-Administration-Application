import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/sales/closing/activities/[lead_id]
 * Get closing activities for a lead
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

    const { data, error } = await adminSupabase
      .from('sales_closing_activities')
      .select('*')
      .eq('lead_id', params.lead_id)
      .order('created_at', { ascending: false })

    if (error) {
      logger.error('Error fetching closing activities:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ activities: data || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/closing/activities/[lead_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

