import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

// GET /api/v1/team-chat/channels/[channel_id]/members - Get channel members
const querySchema = z.object({
  limit: CommonSchemas.pagination.shape.limit,
  offset: CommonSchemas.pagination.shape.offset,
});

export const GET = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { channel_id: string } }
) {
  try {
    const { data: members, error } = await adminSupabase
      .from('support_channel_members')
      .select(`
        *,
        user:system_admin_users!user_id (
          admin_id,
          name,
          email
        )
      `)
      .eq('channel_id', params.channel_id)
      .order('joined_at', { ascending: true })

    if (error) throw error

    return NextResponse.json({ members: members || [] })
  } catch (error: any) {
    logger.error('Error fetching members:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/v1/team-chat/channels/[channel_id]/members - Add member to channel
const bodySchema = z.object({
  // Basic validation - refine as needed
});

export const POST = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { channel_id: string } }
) {
  try {
    const body = await request.json()
    const { user_id, role = 'member' } = body

    if (!user_id) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }

    // Check if already a member
    const { data: existing } = await adminSupabase
      .from('support_channel_members')
      .select('member_id')
      .eq('channel_id', params.channel_id)
      .eq('user_id', user_id)
      .single()

    if (existing) {
      return NextResponse.json(
        { error: 'User is already a member' },
        { status: 400 }
      )
    }

    const { data: member, error } = await adminSupabase
      .from('support_channel_members')
      .insert({
        channel_id: params.channel_id,
        user_id,
        role,
      })
      .select(`
        *,
        user:system_admin_users!user_id (
          admin_id,
          name,
          email
        )
      `)
      .single()

    if (error) throw error

    return NextResponse.json({ member }, { status: 201 })
  } catch (error: any) {
    logger.error('Error adding member:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/v1/team-chat/channels/[channel_id]/members - Remove member
export const DELETE = withErrorHandler(
  withAuth(async (
  request: NextRequest,
  { params }: { params: { channel_id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    if (!userId) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      )
    }

    const { error } = await adminSupabase
      .from('support_channel_members')
      .delete()
      .eq('channel_id', params.channel_id)
      .eq('user_id', userId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    logger.error('Error removing member:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

