import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/marketing/campaigns
 * Get marketing campaigns
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const campaignType = searchParams.get('campaign_type')
    const status = searchParams.get('status')

    let query = adminSupabase
      .from('marketing_campaigns')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (campaignType) {
      query = query.eq('campaign_type', campaignType)
    }
    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching campaigns:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ campaigns: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/marketing/campaigns:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/marketing/campaigns
 * Create marketing campaign
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      campaign_name,
      campaign_type,
      channel,
      target_audience,
      target_channels,
      start_date,
      end_date,
      goal_type,
      goal_value,
      budget_amount,
      campaign_config
    } = body

    if (!campaign_name || !channel) {
      return NextResponse.json(
        { error: 'Missing required fields: campaign_name, channel' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('marketing_campaigns')
      .insert({
        campaign_name,
        campaign_type: campaign_type || 'outbound',
        channel,
        target_audience: target_audience || {},
        target_channels: target_channels || [],
        start_date,
        end_date,
        goal_type,
        goal_value,
        budget_amount,
        campaign_config: campaign_config || {},
        status: 'draft',
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating campaign:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ campaign: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/marketing/campaigns:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

