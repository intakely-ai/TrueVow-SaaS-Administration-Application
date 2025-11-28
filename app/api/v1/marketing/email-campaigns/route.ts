import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/marketing/email-campaigns
 * Get all email campaigns
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')

    let query = adminSupabase
      .from('marketing_email_campaigns')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    const { data: campaigns, error } = await query

    if (error) {
      console.error('Error fetching email campaigns:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ campaigns: campaigns || [] })
  } catch (error: any) {
    console.error('Error fetching email campaigns:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/marketing/email-campaigns
 * Create a new email campaign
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
      subject,
      html_content,
      text_content,
      recipient_list_id,
      scheduled_at,
      status = 'draft',
    } = body

    if (!campaign_name || !subject || !html_content) {
      return NextResponse.json(
        { error: 'campaign_name, subject, and html_content are required' },
        { status: 400 }
      )
    }

    const { data: campaign, error } = await adminSupabase
      .from('marketing_email_campaigns')
      .insert({
        campaign_name,
        subject,
        html_content,
        text_content: text_content || null,
        recipient_list_id: recipient_list_id || null,
        scheduled_at: scheduled_at || null,
        status,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating email campaign:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ campaign }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating email campaign:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

