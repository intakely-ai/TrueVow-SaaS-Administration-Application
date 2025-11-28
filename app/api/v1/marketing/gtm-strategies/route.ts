import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/marketing/gtm-strategies
 * Get GTM strategies
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const strategyType = searchParams.get('strategy_type')
    const status = searchParams.get('strategy_status')

    let query = adminSupabase
      .from('marketing_gtm_strategies')
      .select('*')
      .order('created_at', { ascending: false })

    if (strategyType) {
      query = query.eq('strategy_type', strategyType)
    }
    if (status) {
      query = query.eq('strategy_status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching GTM strategies:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ strategies: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/marketing/gtm-strategies:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/marketing/gtm-strategies
 * Create GTM strategy
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      strategy_name,
      strategy_type,
      execution_plan,
      target_metrics,
      start_date,
      end_date,
      milestones
    } = body

    if (!strategy_name || !strategy_type) {
      return NextResponse.json(
        { error: 'Missing required fields: strategy_name, strategy_type' },
        { status: 400 }
      )
    }

    const totalMilestones = milestones?.length || 0

    const { data, error } = await adminSupabase
      .from('marketing_gtm_strategies')
      .insert({
        strategy_name,
        strategy_type,
        execution_plan: execution_plan || {},
        target_metrics: target_metrics || {},
        start_date,
        end_date,
        milestones: milestones || [],
        strategy_status: 'draft',
        total_milestones: totalMilestones,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating GTM strategy:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ strategy: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/marketing/gtm-strategies:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

