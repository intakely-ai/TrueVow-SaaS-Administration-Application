import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'

// GET /api/v1/team-chat/channels - List team channels
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const channelType = searchParams.get('type')
    const category = searchParams.get('category')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = adminSupabase
      .from('support_team_channels')
      .select(`
        *,
        created_by_user:system_admin_users!created_by (
          admin_id,
          name,
          email
        )
      `)
      .eq('is_archived', false)
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (channelType) {
      query = query.eq('channel_type', channelType)
    }

    if (category) {
      query = query.eq('category', category)
    }

    const { data: channels, error } = await query

    if (error) throw error

    return NextResponse.json({ channels: channels || [] })
  } catch (error: any) {
    console.error('Error fetching channels:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/v1/team-chat/channels - Create new channel
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      channel_name,
      channel_slug,
      channel_description,
      channel_type = 'public',
      category,
    } = body

    if (!channel_name || !channel_slug) {
      return NextResponse.json(
        { error: 'channel_name and channel_slug are required' },
        { status: 400 }
      )
    }

    // TODO: Get current user from session
    const createdBy = '00000000-0000-0000-0000-000000000000' // Placeholder

    const { data: channel, error } = await adminSupabase
      .from('support_team_channels')
      .insert({
        channel_name,
        channel_slug,
        channel_description,
        channel_type,
        category: category || null,
        created_by: createdBy,
      })
      .select(`
        *,
        created_by_user:system_admin_users!created_by (
          admin_id,
          name,
          email
        )
      `)
      .single()

    if (error) throw error

    // Add creator as admin member
    await adminSupabase.from('support_channel_members').insert({
      channel_id: channel.channel_id,
      user_id: createdBy,
      role: 'admin',
    })

    return NextResponse.json({ channel }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating channel:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

