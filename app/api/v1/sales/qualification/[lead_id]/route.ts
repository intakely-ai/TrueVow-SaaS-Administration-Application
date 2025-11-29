import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * GET /api/v1/sales/qualification/[lead_id]
 * Get qualification records for a lead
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
      .from('sales_qualifications')
      .select(`
        *,
        sales_qualification_criteria:criteria_id (
          criteria_id,
          criteria_name,
          minimum_score
        )
      `)
      .eq('lead_id', params.lead_id)
      .order('qualification_date', { ascending: false })

    if (error) {
      logger.error('Error fetching qualifications:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ qualifications: data || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/qualification/[lead_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

