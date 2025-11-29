import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/sales/nudges/[lead_id]
 * Get nudges for a lead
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
      .from('sales_nudges')
      .select('*')
      .eq('lead_id', params.lead_id)
      .order('sent_at', { ascending: false })

    if (error) {
      logger.error('Error fetching nudges:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ nudges: data || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/nudges/[lead_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

